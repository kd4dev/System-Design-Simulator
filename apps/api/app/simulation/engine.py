import json
from typing import Any

import networkx as nx
import numpy as np

from app.schemas.architecture import ArchitectureDefinition
from app.simulation.bottleneck import BottleneckDetector
from app.simulation.components.factory import create_component_simulator
from app.simulation.metrics import MetricsCollector
from app.simulation.traffic import get_traffic_rate


class SimulationEngine:
    def __init__(self, architecture: dict, redis_client=None, simulation_id: str | None = None):
        self.arch = ArchitectureDefinition(**architecture)
        self.graph = nx.DiGraph()
        self.simulators = {}
        self.redis_client = redis_client
        self.simulation_id = simulation_id
        self._build_graph()
        self.collector = MetricsCollector()
        seed = self.arch.settings.seed
        self.rng = np.random.default_rng(seed if seed is not None else 42)

    def _build_graph(self):
        for node in self.arch.nodes:
            self.graph.add_node(node.id, data=node)
            self.simulators[node.id] = create_component_simulator(
                node.type, node.config if isinstance(node.config, dict) else {}
            )
        for edge in self.arch.edges:
            self.graph.add_edge(edge.source, edge.target, data=edge)

    def _publish_snapshot(self, snapshot: dict):
        if self.redis_client and self.simulation_id:
            try:
                self.redis_client.publish(
                    f"simulation:{self.simulation_id}",
                    json.dumps(snapshot)
                )
            except Exception:
                pass  # Non-critical: don't fail simulation if Redis pub/sub fails

    def run(self) -> dict:
        duration = self.arch.settings.duration
        dt = self.arch.settings.timeStep
        t = 0.0
        step_count = 0

        # Detect cycles - if graph has cycles, fall back to simple ordering
        try:
            topological_order = list(nx.topological_sort(self.graph))
        except nx.NetworkXUnfeasible:
            topological_order = list(self.graph.nodes)

        # Identify entry points (nodes with no incoming edges)
        entry_points = [n for n, d in self.graph.in_degree() if d == 0]
        if not entry_points:
            entry_points = [list(self.graph.nodes)[0]] if self.graph.nodes else []

        # Identify cache/CDN-like nodes that split traffic
        cache_types = {'cdn', 'cache', 'redis'}

        while t <= duration:
            total_arrival = get_traffic_rate(self.arch.settings.trafficPattern, t, duration)
            # Add slight random noise to arrival rate for realism
            noise = self.rng.normal(0, total_arrival * 0.02) if total_arrival > 0 else 0
            total_arrival = max(0, total_arrival + noise)

            node_inputs: dict[str, float] = {n: 0.0 for n in self.graph.nodes}

            # Distribute traffic to entry points
            per_entry = total_arrival / max(len(entry_points), 1)
            for ep in entry_points:
                node_inputs[ep] = per_entry

            step_metrics: dict[str, dict[str, Any]] = {}

            for node_id in topological_order:
                arrival = node_inputs[node_id]
                node_data = self.graph.nodes[node_id]['data']
                simulator = self.simulators[node_id]

                result = simulator.process(arrival, dt)

                # Add random noise to latency for realism
                latency_noise = abs(self.rng.normal(0, max(result.latency_std, 0.1)))
                noisy_latency = max(0, result.latency_mean + latency_noise)

                step_metrics[node_id] = {
                    'throughput': result.throughput,
                    'latency': noisy_latency,
                    'error_rate': result.error_rate,
                    'utilization': result.utilization,
                    'queue_depth': result.queue_depth,
                    'dropped': result.dropped,
                }

                # Distribute output to successors
                successors = list(self.graph.successors(node_id))
                if successors:
                    node_type = node_data.type if hasattr(node_data, 'type') else ''
                    if node_type in cache_types:
                        # Cache nodes: only forward cache misses
                        hit_rate = (node_data.config or {}).get('hitRate',
                                    (node_data.config or {}).get('cacheHitRate', 0.8))
                        forwarded = result.throughput * (1 - hit_rate)
                    else:
                        forwarded = result.throughput

                    per_successor = forwarded / max(len(successors), 1)
                    for succ in successors:
                        node_inputs[succ] += per_successor

            self.collector.collect(t, step_metrics)

            # Publish every 10 steps for real-time streaming
            step_count += 1
            if step_count % 10 == 0:
                # Compute aggregate metrics for this snapshot
                all_throughputs = [m['throughput'] for m in step_metrics.values()]
                all_latencies = [m['latency'] for m in step_metrics.values() if m['latency'] > 0]
                all_errors = [m['error_rate'] for m in step_metrics.values()]
                snapshot = {
                    'timestamp': round(t, 2),
                    'throughput': round(sum(all_throughputs) / max(len(all_throughputs), 1), 1),
                    'avg_latency': round(sum(all_latencies) / max(len(all_latencies), 1), 2) if all_latencies else 0,
                    'error_rate': round(max(all_errors) if all_errors else 0, 4),
                    'nodes': {nid: {k: round(v, 3) if isinstance(v, float) else v for k, v in m.items()} for nid, m in step_metrics.items()},
                }
                self._publish_snapshot(snapshot)

            t += dt

        summary, node_summary = self.collector.summarize()
        bottlenecks = BottleneckDetector.detect(
            node_summary, [n.model_dump() for n in self.arch.nodes]
        )

        return {
            'summary_metrics': summary,
            'time_series': self.collector.snapshots,
            'node_metrics': node_summary,
            'bottlenecks': [b.model_dump() for b in bottlenecks],
        }

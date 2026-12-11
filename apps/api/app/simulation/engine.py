from typing import Any

import networkx as nx
import numpy as np

from app.schemas.architecture import ArchitectureDefinition, extract_node_type
from app.simulation.bottleneck import BottleneckDetector
from app.simulation.components.factory import create_component_simulator
from app.simulation.metrics import MetricsCollector
from app.simulation.traffic import get_traffic_rate


class SimulationEngine:
    def __init__(self, architecture: dict[str, Any]):
        self.arch = ArchitectureDefinition(**architecture)
        self.graph = nx.DiGraph()
        self.simulators: dict[str, Any] = {}
        self._build_graph()
        seed = self.arch.settings.seed
        self.rng = np.random.default_rng(seed if seed is not None else 42)

    def _build_graph(self) -> None:
        for node in self.arch.nodes:
            self.graph.add_node(node.id, data=node)
            resolved_type = extract_node_type(node)
            self.simulators[node.id] = create_component_simulator(
                resolved_type, node.config if isinstance(node.config, dict) else {}
            )
        for edge in self.arch.edges:
            if edge.source in self.graph and edge.target in self.graph:
                self.graph.add_edge(edge.source, edge.target, data=edge)

    def _resolve_order(self, entry_points: list[str]) -> list[str]:
        """Compute topological order for DAGs or BFS-ordered traversal for cyclic graphs."""
        try:
            return list(nx.topological_sort(self.graph))
        except nx.NetworkXUnfeasible:
            ordered: list[str] = []
            visited: set[str] = set()
            for ep in entry_points:
                for node in nx.bfs_tree(self.graph, ep).nodes:
                    if node not in visited:
                        visited.add(node)
                        ordered.append(node)
            for node in self.graph.nodes:
                if node not in visited:
                    visited.add(node)
                    ordered.append(node)
            return ordered

    def _identify_entry_points(self) -> list[str]:
        client_entry_points = [
            n
            for n in self.graph.nodes
            if extract_node_type(self.graph.nodes[n]["data"]) in ("client", "traffic-generator")
        ]
        if client_entry_points:
            return client_entry_points

        sink_types = {
            "database",
            "postgresql",
            "mysql",
            "mongodb",
            "dynamodb",
            "object-storage",
            "storage",
            "s3",
            "blob",
            "redis",
            "cache",
        }
        candidates = [
            n
            for n, deg in self.graph.in_degree()
            if deg == 0 and extract_node_type(self.graph.nodes[n]["data"]) not in sink_types
        ]
        if candidates:
            return candidates
        return [next(iter(self.graph.nodes))] if self.graph.nodes else []

    def _distribute_to_edges(
        self, node_id: str, forwarded: float, out_edges: list[tuple[str, str, dict[str, Any]]]
    ) -> list[tuple[str, str, float]]:
        """Split forwarded traffic across outgoing edges using explicit edge weights or equal shares."""
        if not out_edges or forwarded <= 0:
            return [(e[2]["data"].id, e[1], 0.0) for e in out_edges]

        raw_weights: list[float] = []
        has_explicit_weights = False
        for _, _, edge_attr in out_edges:
            edge_obj = edge_attr["data"]
            cfg = edge_obj.config if isinstance(edge_obj.config, dict) else {}
            w = cfg.get("trafficPercentage", cfg.get("weight"))
            if isinstance(w, (int, float)) and w >= 0:
                has_explicit_weights = True
                raw_weights.append(float(w))
            else:
                raw_weights.append(1.0)

        if has_explicit_weights:
            total_w = sum(raw_weights)
            shares = [w / total_w if total_w > 0 else 1.0 / len(out_edges) for w in raw_weights]
        else:
            shares = [1.0 / len(out_edges)] * len(out_edges)

        return [
            (edge_attr["data"].id, target_id, forwarded * share)
            for (_, target_id, edge_attr), share in zip(out_edges, shares, strict=True)
        ]

    def run(self) -> dict[str, Any]:
        duration = max(0.1, float(self.arch.settings.duration))
        dt = max(0.05, float(self.arch.settings.timeStep))
        t = 0.0

        entry_points = self._identify_entry_points()
        traversal_order = self._resolve_order(entry_points)
        collector = MetricsCollector(entry_node_ids=set(entry_points), dt=dt)

        cache_types = {"cdn", "cache", "redis", "memcached"}

        while t <= duration + 1e-9:
            total_arrival = get_traffic_rate(self.arch.settings.trafficPattern, t, duration)
            noise = self.rng.normal(0, total_arrival * 0.02) if total_arrival > 0 else 0.0
            total_arrival = max(0.0, total_arrival + noise)

            node_inputs: dict[str, float] = {n: 0.0 for n in self.graph.nodes}
            per_entry = total_arrival / max(len(entry_points), 1)
            for ep in entry_points:
                node_inputs[ep] = per_entry

            step_metrics: dict[str, dict[str, Any]] = {}
            edge_flows: dict[str, dict[str, Any]] = {}
            node_cumulative_latency: dict[str, float] = {n: 0.0 for n in self.graph.nodes}

            for node_id in traversal_order:
                arrival = node_inputs[node_id]
                node_data = self.graph.nodes[node_id]["data"]
                simulator = self.simulators[node_id]

                result = simulator.process(arrival, dt)

                latency_noise = (
                    abs(self.rng.normal(0, max(result.latency_std, 0.1))) if arrival > 0 else 0.0
                )
                noisy_latency = max(0.0, result.latency_mean + latency_noise)

                step_metrics[node_id] = {
                    "throughput": round(result.throughput, 2),
                    "latency": round(noisy_latency, 2),
                    "error_rate": round(result.error_rate, 4),
                    "utilization": round(result.utilization, 4),
                    "queue_depth": round(result.queue_depth, 2),
                    "dropped": round(result.dropped, 2),
                }

                # Propagate cumulative path latency to downstream nodes
                path_latency_here = node_cumulative_latency[node_id] + (noisy_latency if arrival > 0 else 0.0)

                out_edges = list(self.graph.out_edges(node_id, data=True))
                if out_edges:
                    node_type = extract_node_type(node_data)
                    if node_type in cache_types:
                        cfg = node_data.config if isinstance(node_data.config, dict) else {}
                        hit_rate = float(cfg.get("hitRate", cfg.get("cacheHitRate", 0.8)))
                        forwarded = result.throughput * max(0.0, 1.0 - hit_rate)
                    else:
                        forwarded = result.throughput

                    for edge_id, succ, flow_rps in self._distribute_to_edges(node_id, forwarded, out_edges):
                        node_inputs[succ] += flow_rps
                        edge_flows[edge_id] = {
                            "rps": round(flow_rps, 2),
                            "utilization": round(result.utilization, 4),
                        }
                        if flow_rps > 0:
                            node_cumulative_latency[succ] = max(node_cumulative_latency[succ], path_latency_here)

            # Compute system-wide ingress, critical-path latency, and dropped fraction
            total_dropped = sum(m["dropped"] for m in step_metrics.values())
            system_error = min(1.0, total_dropped / total_arrival) if total_arrival > 0 else 0.0

            active_path_latencies = [
                node_cumulative_latency[n] + step_metrics[n]["latency"]
                for n in self.graph.nodes
                if node_inputs[n] > 0 and self.graph.out_degree(n) == 0
            ]
            if not active_path_latencies:
                active_path_latencies = [
                    node_cumulative_latency[n] + step_metrics[n]["latency"]
                    for n in self.graph.nodes
                    if node_inputs[n] > 0
                ]
            end_to_end_latency = max(active_path_latencies) if active_path_latencies else 0.0

            collector.collect(
                t=t,
                node_metrics=step_metrics,
                edge_flows=edge_flows,
                system_ingress=total_arrival,
                end_to_end_latency=end_to_end_latency,
                system_error_rate=system_error,
            )

            t += dt

        summary, node_summary = collector.summarize()
        bottlenecks = BottleneckDetector.detect(
            node_summary, [n.model_dump() for n in self.arch.nodes]
        )

        return {
            "summary_metrics": summary,
            "time_series": collector.snapshots,
            "node_metrics": node_summary,
            "bottlenecks": [b.model_dump() for b in bottlenecks],
        }

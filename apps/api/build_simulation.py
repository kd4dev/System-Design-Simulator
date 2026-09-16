import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/simulation/__init__.py": "",
    "app/simulation/components/__init__.py": "",
    
    "app/simulation/queueing.py": """import math

def mm1_metrics(arrival_rate: float, service_rate: float):
    if service_rate <= 0:
        return 1.0, float('inf'), float('inf')
    utilization = arrival_rate / service_rate
    if utilization >= 1:
        return 1.0, float('inf'), float('inf')
    avg_queue = (utilization ** 2) / (1 - utilization)
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0
    return utilization, avg_queue, avg_wait

def erlang_c(servers: int, traffic_intensity: float) -> float:
    if traffic_intensity >= servers:
        return 1.0
    u = traffic_intensity / servers
    
    sum_terms = 0.0
    for k in range(servers):
        sum_terms += (traffic_intensity ** k) / math.factorial(k)
        
    p0_inv = sum_terms + ((traffic_intensity ** servers) / (math.factorial(servers) * (1 - u)))
    p0 = 1.0 / p0_inv
    
    prob_wait = ((traffic_intensity ** servers) * p0) / (math.factorial(servers) * (1 - u))
    return min(1.0, max(0.0, prob_wait))

def mmc_metrics(arrival_rate: float, service_rate: float, servers: int):
    if service_rate <= 0 or servers <= 0:
        return 1.0, float('inf'), float('inf')
        
    traffic_intensity = arrival_rate / service_rate
    utilization = traffic_intensity / servers
    
    if utilization >= 1:
        return 1.0, float('inf'), float('inf')
        
    prob_wait = erlang_c(servers, traffic_intensity)
    avg_queue = prob_wait * (utilization / (1 - utilization))
    avg_wait = avg_queue / arrival_rate if arrival_rate > 0 else 0
    
    return utilization, avg_queue, avg_wait

def littles_law(arrival_rate: float, avg_time: float) -> float:
    return arrival_rate * avg_time
""",

    "app/simulation/traffic.py": """from typing import List, Dict, Any
from app.schemas.architecture import TrafficPattern, TrafficSegment

def get_traffic_rate(pattern: TrafficPattern, t: float, duration: float) -> float:
    ptype = pattern.type
    if ptype == "constant":
        return pattern.rate or 100.0
    elif ptype == "ramp":
        start = pattern.start_rate or 10.0
        end = pattern.end_rate or 1000.0
        progress = min(1.0, max(0.0, t / duration))
        return start + progress * (end - start)
    elif ptype == "burst":
        base = pattern.base_rate or 50.0
        burst = pattern.burst_rate or 500.0
        burst_dur = pattern.burst_duration or 10.0
        burst_int = pattern.burst_interval or 30.0
        cycle_time = t % burst_int
        if cycle_time < burst_dur:
            return burst
        return base
    elif ptype == "spike":
        base = pattern.base_rate or 50.0
        spike = pattern.spike_rate or 1000.0
        spike_at = pattern.spike_at or duration / 2
        # simple triangle spike over 5 seconds
        if abs(t - spike_at) < 2.5:
            return spike
        return base
    elif ptype == "custom":
        if not pattern.segments:
            return 0.0
        for seg in pattern.segments:
            if seg.startTime <= t <= seg.endTime:
                return seg.rate
        return 0.0
    return 100.0
""",

    "app/simulation/metrics.py": """import numpy as np
from typing import Dict, Any, List

class MetricsCollector:
    def __init__(self):
        self.snapshots = []
        self.node_series = {}

    def collect(self, t: float, node_metrics: Dict[str, Any]):
        snapshot = {"timestamp": t, "nodes": node_metrics}
        self.snapshots.append(snapshot)
        
        for node_id, metrics in node_metrics.items():
            if node_id not in self.node_series:
                self.node_series[node_id] = {
                    "throughput": [],
                    "latency": [],
                    "error_rate": [],
                    "utilization": [],
                    "queue_depth": []
                }
            self.node_series[node_id]["throughput"].append(metrics.get("throughput", 0))
            self.node_series[node_id]["latency"].append(metrics.get("latency", 0))
            self.node_series[node_id]["error_rate"].append(metrics.get("error_rate", 0))
            self.node_series[node_id]["utilization"].append(metrics.get("utilization", 0))
            self.node_series[node_id]["queue_depth"].append(metrics.get("queue_depth", 0))

    def summarize(self) -> tuple[Dict[str, Any], Dict[str, Any]]:
        summary_metrics = {}
        final_node_metrics = {}
        
        for node_id, series in self.node_series.items():
            latencies = np.array(series["latency"])
            throughputs = np.array(series["throughput"])
            
            final_node_metrics[node_id] = {
                "avg_throughput": float(np.mean(throughputs)),
                "max_throughput": float(np.max(throughputs)),
                "p50_latency": float(np.percentile(latencies, 50)) if len(latencies) else 0,
                "p90_latency": float(np.percentile(latencies, 90)) if len(latencies) else 0,
                "p95_latency": float(np.percentile(latencies, 95)) if len(latencies) else 0,
                "p99_latency": float(np.percentile(latencies, 99)) if len(latencies) else 0,
                "avg_utilization": float(np.mean(series["utilization"])),
                "max_queue": float(np.max(series["queue_depth"]))
            }
            
        summary_metrics["total_snapshots"] = len(self.snapshots)
        # Assuming we have a client node to track total throughput/latency
        client_node = next((nid for nid in self.node_series if "client" in nid.lower()), None)
        if client_node:
            summary_metrics["system_throughput"] = final_node_metrics[client_node]["avg_throughput"]
            summary_metrics["system_p95_latency"] = final_node_metrics[client_node]["p95_latency"]
            
        return summary_metrics, final_node_metrics
""",

    "app/simulation/bottleneck.py": """from typing import Dict, Any, List
from app.schemas.simulation import BottleneckInfo

class BottleneckDetector:
    @staticmethod
    def detect(node_metrics: Dict[str, Any], nodes: List[Dict[str, Any]]) -> List[BottleneckInfo]:
        bottlenecks = []
        node_lookup = {n["id"]: n for n in nodes}
        
        for node_id, metrics in node_metrics.items():
            node = node_lookup.get(node_id, {})
            label = node.get("label", node_id)
            
            util = metrics.get("avg_utilization", 0)
            if util > 0.85:
                bottlenecks.append(BottleneckInfo(
                    node_id=node_id,
                    node_label=label,
                    severity="high" if util > 0.95 else "medium",
                    reason=f"High utilization ({util*100:.1f}%)",
                    impact="Increased latency and potential dropped requests",
                    mitigation="Scale up/out or add caching"
                ))
                
            max_q = metrics.get("max_queue", 0)
            if max_q > 100:
                bottlenecks.append(BottleneckInfo(
                    node_id=node_id,
                    node_label=label,
                    severity="high",
                    reason=f"Queue growth detected (max queue: {max_q:.1f})",
                    impact="Significant latency degradation",
                    mitigation="Increase processing capacity or rate limiting"
                ))
                
        return bottlenecks
""",

    "app/simulation/components/base.py": """from abc import ABC, abstractmethod
from typing import Dict, Any
from dataclasses import dataclass

@dataclass
class ComponentResult:
    throughput: float
    latency_mean: float
    latency_std: float
    error_rate: float
    utilization: float
    queue_depth: float
    dropped: float

class BaseComponentSimulator(ABC):
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        
    @abstractmethod
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        pass
""",

    "app/simulation/components/service.py": """from app.simulation.components.base import BaseComponentSimulator, ComponentResult
from app.simulation.queueing import mmc_metrics

class ServiceSimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        servers = self.config.get("replicas", 1)
        # capacity per server in req/s
        capacity_per_server = self.config.get("capacity", 100.0) 
        service_rate = capacity_per_server * servers
        
        base_latency = self.config.get("baseLatency", 50.0) / 1000.0 # to seconds
        
        utilization, avg_queue, avg_wait = mmc_metrics(arrival_rate, capacity_per_server, servers)
        
        error_rate = 0.0
        dropped = 0.0
        
        if utilization >= 1.0:
            dropped = arrival_rate - service_rate
            throughput = service_rate
            error_rate = dropped / arrival_rate if arrival_rate > 0 else 0
            avg_wait = 5.0 # Max timeout
        else:
            throughput = arrival_rate
            
        latency = base_latency + avg_wait
        
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency * 1000, # ms
            latency_std=latency * 0.1 * 1000,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=avg_queue,
            dropped=dropped
        )
""",

    "app/simulation/engine.py": """import networkx as nx
import numpy as np
from typing import Dict, Any
from app.schemas.architecture import ArchitectureDefinition
from app.models.simulation_result import SimulationResult
from app.simulation.traffic import get_traffic_rate
from app.simulation.metrics import MetricsCollector
from app.simulation.bottleneck import BottleneckDetector
from app.simulation.components.service import ServiceSimulator

class SimulationEngine:
    def __init__(self, architecture: dict):
        self.arch = ArchitectureDefinition(**architecture)
        self.graph = nx.DiGraph()
        self._build_graph()
        self.collector = MetricsCollector()
        
    def _build_graph(self):
        for node in self.arch.nodes:
            self.graph.add_node(node.id, data=node)
        for edge in self.arch.edges:
            self.graph.add_edge(edge.source, edge.target, data=edge)
            
    def run(self) -> dict:
        duration = self.arch.settings.duration
        dt = self.arch.settings.timeStep
        t = 0.0
        
        topological_order = list(nx.topological_sort(self.graph))
        
        while t <= duration:
            # Generate traffic at entry points (in-degree 0)
            entry_points = [n for n, d in self.graph.in_degree() if d == 0]
            
            node_inputs = {n: 0.0 for n in self.graph.nodes}
            
            # Simple assumption: evenly split traffic across entry points
            total_arrival = get_traffic_rate(self.arch.settings.trafficPattern, t, duration)
            for ep in entry_points:
                node_inputs[ep] = total_arrival / len(entry_points) if entry_points else 0
                
            step_metrics = {}
            
            for node_id in topological_order:
                arrival = node_inputs[node_id]
                node_data = self.graph.nodes[node_id]["data"]
                
                # Default to ServiceSimulator for this mock
                # In full version, use factory based on node_data.type
                sim = ServiceSimulator(node_data.config)
                result = sim.process(arrival, dt)
                
                step_metrics[node_id] = {
                    "throughput": result.throughput,
                    "latency": result.latency_mean,
                    "error_rate": result.error_rate,
                    "utilization": result.utilization,
                    "queue_depth": result.queue_depth
                }
                
                # Distribute throughput to successors
                successors = list(self.graph.successors(node_id))
                if successors:
                    split = result.throughput / len(successors)
                    for succ in successors:
                        node_inputs[succ] += split
                        
            self.collector.collect(t, step_metrics)
            t += dt
            
        summary, node_summary = self.collector.summarize()
        bottlenecks = BottleneckDetector.detect(node_summary, [n.model_dump() for n in self.arch.nodes])
        
        return {
            "summary_metrics": summary,
            "time_series": self.collector.snapshots,
            "node_metrics": node_summary,
            "bottlenecks": [b.model_dump() for b in bottlenecks]
        }
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("Simulation engine created")

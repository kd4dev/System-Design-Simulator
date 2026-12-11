from typing import Any

import numpy as np


class MetricsCollector:
    def __init__(self, entry_node_ids: set[str] | None = None, dt: float = 0.1):
        self.snapshots: list[dict[str, Any]] = []
        self.node_series: dict[str, dict[str, list[float]]] = {}
        self.entry_node_ids = entry_node_ids or set()
        self.dt = dt
        self.system_ingress_series: list[float] = []
        self.system_latency_series: list[float] = []
        self.system_error_series: list[float] = []

    def collect(
        self,
        t: float,
        node_metrics: dict[str, Any],
        edge_flows: dict[str, dict[str, Any]] | None = None,
        system_ingress: float = 0.0,
        end_to_end_latency: float = 0.0,
        system_error_rate: float = 0.0,
    ) -> None:
        snapshot: dict[str, Any] = {
            "timestamp": round(t, 3),
            "nodes": node_metrics,
            "edges": edge_flows or {},
        }
        self.snapshots.append(snapshot)
        self.system_ingress_series.append(system_ingress)
        self.system_latency_series.append(end_to_end_latency)
        self.system_error_series.append(system_error_rate)

        for node_id, metrics in node_metrics.items():
            if node_id not in self.node_series:
                self.node_series[node_id] = {
                    "throughput": [],
                    "latency": [],
                    "error_rate": [],
                    "utilization": [],
                    "queue_depth": [],
                    "dropped": [],
                }
            self.node_series[node_id]["throughput"].append(metrics.get("throughput", 0.0))
            self.node_series[node_id]["latency"].append(metrics.get("latency", 0.0))
            self.node_series[node_id]["error_rate"].append(metrics.get("error_rate", 0.0))
            self.node_series[node_id]["utilization"].append(metrics.get("utilization", 0.0))
            self.node_series[node_id]["queue_depth"].append(metrics.get("queue_depth", 0.0))
            self.node_series[node_id]["dropped"].append(metrics.get("dropped", 0.0))

    def summarize(self) -> tuple[dict[str, Any], dict[str, Any]]:
        node_summary: dict[str, Any] = {}

        for node_id, series in self.node_series.items():
            latencies = np.array(series["latency"])
            throughputs = np.array(series["throughput"])
            errors = np.array(series["error_rate"])
            utilizations = np.array(series["utilization"])
            queues = np.array(series["queue_depth"])

            node_summary[node_id] = {
                "avg_throughput": round(float(np.mean(throughputs)), 2),
                "max_throughput": round(float(np.max(throughputs)), 2),
                "avg_latency": round(float(np.mean(latencies)), 2),
                "p50_latency": round(float(np.percentile(latencies, 50)), 2) if len(latencies) else 0.0,
                "p90_latency": round(float(np.percentile(latencies, 90)), 2) if len(latencies) else 0.0,
                "p95_latency": round(float(np.percentile(latencies, 95)), 2) if len(latencies) else 0.0,
                "p99_latency": round(float(np.percentile(latencies, 99)), 2) if len(latencies) else 0.0,
                "avg_error_rate": round(float(np.mean(errors)), 4),
                "avg_utilization": round(float(np.mean(utilizations)), 4),
                "max_utilization": round(float(np.max(utilizations)), 4),
                "avg_queue_depth": round(float(np.mean(queues)), 2),
                "max_queue_depth": round(float(np.max(queues)), 2),
            }

        ingress_arr = np.array(self.system_ingress_series) if self.system_ingress_series else np.array([0.0])
        lat_arr = np.array(self.system_latency_series) if self.system_latency_series else np.array([0.0])
        err_arr = np.array(self.system_error_series) if self.system_error_series else np.array([0.0])

        total_requests = round(float(np.sum(ingress_arr) * self.dt), 0)
        avg_tput = round(float(np.mean(ingress_arr)), 2)
        peak_tput = round(float(np.max(ingress_arr)), 2)
        avg_lat = round(float(np.mean(lat_arr)), 2)
        p50_lat = round(float(np.percentile(lat_arr, 50)), 2)
        p90_lat = round(float(np.percentile(lat_arr, 90)), 2)
        p95_lat = round(float(np.percentile(lat_arr, 95)), 2)
        p99_lat = round(float(np.percentile(lat_arr, 99)), 2)
        avg_err = round(float(np.mean(err_arr)), 4)

        summary = {
            "total_snapshots": len(self.snapshots),
            "total_requests": total_requests,
            "avg_throughput": avg_tput,
            "peak_throughput": peak_tput,
            "system_avg_throughput": avg_tput,
            "avg_latency": avg_lat,
            "system_avg_latency": avg_lat,
            "p50_latency": p50_lat,
            "system_p50_latency": p50_lat,
            "p90_latency": p90_lat,
            "system_p90_latency": p90_lat,
            "p95_latency": p95_lat,
            "system_p95_latency": p95_lat,
            "p99_latency": p99_lat,
            "system_p99_latency": p99_lat,
            "overall_error_rate": avg_err,
            "system_avg_error_rate": avg_err,
        }

        return summary, node_summary

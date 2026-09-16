from typing import Any

import numpy as np


class MetricsCollector:
    def __init__(self):
        self.snapshots: list[dict] = []
        self.node_series: dict[str, dict[str, list[float]]] = {}

    def collect(self, t: float, node_metrics: dict[str, Any]):
        snapshot = {'timestamp': round(t, 3), 'nodes': node_metrics}
        self.snapshots.append(snapshot)

        for node_id, metrics in node_metrics.items():
            if node_id not in self.node_series:
                self.node_series[node_id] = {
                    'throughput': [], 'latency': [], 'error_rate': [],
                    'utilization': [], 'queue_depth': [],
                }
            self.node_series[node_id]['throughput'].append(metrics.get('throughput', 0))
            self.node_series[node_id]['latency'].append(metrics.get('latency', 0))
            self.node_series[node_id]['error_rate'].append(metrics.get('error_rate', 0))
            self.node_series[node_id]['utilization'].append(metrics.get('utilization', 0))
            self.node_series[node_id]['queue_depth'].append(metrics.get('queue_depth', 0))

    def summarize(self) -> tuple[dict[str, Any], dict[str, Any]]:
        node_summary: dict[str, Any] = {}
        all_latencies: list[float] = []
        all_throughputs: list[float] = []
        all_errors: list[float] = []
        total_requests = 0.0

        for node_id, series in self.node_series.items():
            latencies = np.array(series['latency'])
            throughputs = np.array(series['throughput'])
            errors = np.array(series['error_rate'])
            utilizations = np.array(series['utilization'])
            queues = np.array(series['queue_depth'])

            node_summary[node_id] = {
                'avg_throughput': round(float(np.mean(throughputs)), 2),
                'max_throughput': round(float(np.max(throughputs)), 2),
                'avg_latency': round(float(np.mean(latencies)), 2),
                'p50_latency': round(float(np.percentile(latencies, 50)), 2) if len(latencies) else 0,
                'p90_latency': round(float(np.percentile(latencies, 90)), 2) if len(latencies) else 0,
                'p95_latency': round(float(np.percentile(latencies, 95)), 2) if len(latencies) else 0,
                'p99_latency': round(float(np.percentile(latencies, 99)), 2) if len(latencies) else 0,
                'avg_error_rate': round(float(np.mean(errors)), 4),
                'avg_utilization': round(float(np.mean(utilizations)), 4),
                'max_utilization': round(float(np.max(utilizations)), 4),
                'avg_queue_depth': round(float(np.mean(queues)), 2),
                'max_queue_depth': round(float(np.max(queues)), 2),
            }
            all_latencies.extend(latencies.tolist())
            all_throughputs.extend(throughputs.tolist())
            all_errors.extend(errors.tolist())

        # Aggregate system-level metrics
        all_lat_arr = np.array(all_latencies) if all_latencies else np.array([0])
        summary = {
            'total_snapshots': len(self.snapshots),
            'total_requests': round(sum(float(np.sum(s['throughput'])) for s in self.node_series.values()), 0),
            'avg_throughput': round(float(np.mean(all_throughputs)), 2) if all_throughputs else 0,
            'peak_throughput': round(float(np.max(all_throughputs)), 2) if all_throughputs else 0,
            'system_avg_throughput': round(float(np.mean(all_throughputs)), 2) if all_throughputs else 0,
            'avg_latency': round(float(np.mean(all_lat_arr)), 2),
            'system_avg_latency': round(float(np.mean(all_lat_arr)), 2),
            'p50_latency': round(float(np.percentile(all_lat_arr, 50)), 2),
            'system_p50_latency': round(float(np.percentile(all_lat_arr, 50)), 2),
            'p90_latency': round(float(np.percentile(all_lat_arr, 90)), 2),
            'system_p90_latency': round(float(np.percentile(all_lat_arr, 90)), 2),
            'p95_latency': round(float(np.percentile(all_lat_arr, 95)), 2),
            'system_p95_latency': round(float(np.percentile(all_lat_arr, 95)), 2),
            'p99_latency': round(float(np.percentile(all_lat_arr, 99)), 2),
            'system_p99_latency': round(float(np.percentile(all_lat_arr, 99)), 2),
            'overall_error_rate': round(float(np.mean(all_errors)), 4) if all_errors else 0,
            'system_avg_error_rate': round(float(np.mean(all_errors)), 4) if all_errors else 0,
        }

        return summary, node_summary

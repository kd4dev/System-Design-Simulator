from typing import Any

from app.schemas.architecture import extract_node_label
from app.schemas.simulation import BottleneckInfo


class BottleneckDetector:
    @staticmethod
    def detect(node_metrics: dict[str, Any], nodes: list[dict[str, Any]]) -> list[BottleneckInfo]:
        bottlenecks: list[BottleneckInfo] = []
        node_lookup = {n["id"]: n for n in nodes}

        for node_id, metrics in node_metrics.items():
            node = node_lookup.get(node_id, {})
            label = extract_node_label(node) if node else node_id

            util = metrics.get("avg_utilization", 0.0)
            if util > 0.85:
                bottlenecks.append(
                    BottleneckInfo(
                        node_id=node_id,
                        node_label=label,
                        severity="high" if util > 0.95 else "medium",
                        reason=f"High utilization ({util * 100:.1f}%)",
                        impact="Increased latency and potential dropped requests",
                        mitigation="Scale up/out or add caching",
                    )
                )

            max_q = metrics.get("max_queue_depth", metrics.get("max_queue", 0.0))
            if max_q > 50:
                bottlenecks.append(
                    BottleneckInfo(
                        node_id=node_id,
                        node_label=label,
                        severity="high" if max_q > 150 else "medium",
                        reason=f"Queue growth detected (max queue: {max_q:.1f} requests)",
                        impact="Significant latency degradation under peak load",
                        mitigation="Increase processing capacity, add replicas, or apply rate limiting",
                    )
                )

            err_rate = metrics.get("avg_error_rate", 0.0)
            if err_rate > 0.05:
                bottlenecks.append(
                    BottleneckInfo(
                        node_id=node_id,
                        node_label=label,
                        severity="high" if err_rate > 0.15 else "medium",
                        reason=f"Elevated request failures ({err_rate * 100:.1f}% error rate)",
                        impact="Requests are being dropped or failing downstream checks",
                        mitigation="Add replicas, raise rate limits, or introduce a circuit breaker",
                    )
                )

        return bottlenecks

from typing import Any

from app.schemas.simulation import BottleneckInfo


class BottleneckDetector:
    @staticmethod
    def detect(node_metrics: dict[str, Any], nodes: list[dict[str, Any]]) -> list[BottleneckInfo]:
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

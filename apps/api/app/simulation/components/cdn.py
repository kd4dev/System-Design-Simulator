from .base import BaseComponentSimulator, ComponentResult


class CDNSimulator(BaseComponentSimulator):
    """Models an edge CDN layer absorbing cache hits across global PoPs."""

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        hit_rate = min(1.0, max(0.0, float(self.config.get("cacheHitRate", self.config.get("hitRate", 0.9)))))
        edge_locations = max(1, int(self.config.get("edgeLocations", 50)))
        hit_latency = max(0.5, float(self.config.get("latency", 2.0)))

        # Edge capacity scales with number of global PoPs
        edge_capacity = edge_locations * 5000.0
        utilization = min(1.0, arrival_rate / edge_capacity)

        if arrival_rate > edge_capacity:
            throughput = edge_capacity
            dropped = arrival_rate - edge_capacity
            error_rate = dropped / arrival_rate
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0

        # Effective edge latency decreases slightly with higher hit rate and more PoPs
        effective_latency = hit_latency * (1.0 - min(0.3, edge_locations / 500.0)) + (1.0 - hit_rate) * 2.0

        return ComponentResult(
            throughput=throughput,
            latency_mean=effective_latency,
            latency_std=effective_latency * 0.15,
            error_rate=error_rate,
            utilization=utilization,
            queue_depth=0.0,
            dropped=dropped,
        )

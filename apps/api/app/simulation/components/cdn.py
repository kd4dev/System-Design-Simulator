from .base import BaseComponentSimulator, ComponentResult


class CDNSimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        hit_rate = self.config.get('cacheHitRate', 0.8)
        
        # CDN splits traffic: hit portion served instantly, miss portion passed downstream
        throughput = arrival_rate
        served_from_cdn = arrival_rate * hit_rate
        
        latency = 1.5  # Very low latency for CDN hits
        
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.2,
            error_rate=0.0,
            utilization=0.1,  # CDNs typically have massive capacity
            queue_depth=0.0,
            dropped=0.0
        )

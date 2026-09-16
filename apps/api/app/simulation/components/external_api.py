from .base import BaseComponentSimulator, ComponentResult


class ExternalAPISimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        latency = self.config.get('latency', 100.0)
        base_error_rate = self.config.get('errorRate', 0.05)
        capacity = self.config.get('capacity', 1000)
        
        utilization = arrival_rate / max(capacity, 1)
        
        if arrival_rate > capacity:
            throughput = float(capacity)
            dropped = arrival_rate - capacity
            load_error = dropped / arrival_rate
            error_rate = min(1.0, base_error_rate + load_error)
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = base_error_rate
            
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.3,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped
        )

from .base import BaseComponentSimulator, ComponentResult


class LoadBalancerSimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        max_connections = self.config.get('maxConnections', 10000)
        
        if arrival_rate > max_connections:
            throughput = float(max_connections)
            dropped = arrival_rate - max_connections
            error_rate = dropped / arrival_rate
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            
        return ComponentResult(
            throughput=throughput,
            latency_mean=0.5,
            latency_std=0.1,
            error_rate=error_rate,
            utilization=arrival_rate / max(max_connections, 1),
            queue_depth=0.0,
            dropped=dropped
        )

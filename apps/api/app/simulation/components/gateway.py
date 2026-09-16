from .base import BaseComponentSimulator, ComponentResult


class GatewaySimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        rate_limit = self.config.get('rateLimitPerSecond', 10000)
        auth_enabled = self.config.get('authEnabled', False)
        logging_enabled = self.config.get('loggingEnabled', False)
        
        base_latency = 2.0
        if auth_enabled:
            base_latency += 1.0
        if logging_enabled:
            base_latency += 0.5
            
        if arrival_rate > rate_limit:
            throughput = float(rate_limit)
            dropped = arrival_rate - rate_limit
            error_rate = dropped / arrival_rate
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            
        return ComponentResult(
            throughput=throughput,
            latency_mean=base_latency,
            latency_std=base_latency * 0.2,
            error_rate=error_rate,
            utilization=arrival_rate / max(rate_limit, 1),
            queue_depth=0.0,
            dropped=dropped
        )

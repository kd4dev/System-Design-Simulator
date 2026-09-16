from .base import BaseComponentSimulator, ComponentResult


class ClientSimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        # Client just generates traffic
        return ComponentResult(
            throughput=arrival_rate,
            latency_mean=0.0,
            latency_std=0.0,
            error_rate=0.0,
            utilization=0.0,
            queue_depth=0.0,
            dropped=0.0
        )

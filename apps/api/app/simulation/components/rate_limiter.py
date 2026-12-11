from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class RateLimiterSimulator(BaseComponentSimulator):
    """Simulates a stateful Token Bucket rate limiter.

    Sustains ``rateLimitPerSecond`` continuously and uses ``burstCapacity`` as a
    burst token reserve to absorb temporary spikes above the sustained rate.
    """

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.burst_capacity = max(0.0, float(self.config.get("burstCapacity", 0.0)))
        self.burst_tokens = self.burst_capacity

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        rate_limit = max(1.0, float(self.config.get("rateLimitPerSecond", 5000)))
        burst_cap = max(0.0, float(self.config.get("burstCapacity", 0.0)))
        base_latency = max(0.1, float(self.config.get("baseLatency", self.config.get("latency", 1.0))))
        dt = max(time_step, 1e-6)

        if arrival_rate <= rate_limit:
            # Spare capacity refills the burst bucket
            spare = (rate_limit - arrival_rate) * dt
            self.burst_tokens = min(burst_cap, self.burst_tokens + spare)
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            utilization = arrival_rate / rate_limit
        else:
            excess_requests = (arrival_rate - rate_limit) * dt
            absorbed = min(excess_requests, self.burst_tokens)
            self.burst_tokens -= absorbed
            throughput = rate_limit + (absorbed / dt)
            dropped = max(0.0, arrival_rate - throughput)
            error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0
            utilization = 1.0

        return ComponentResult(
            throughput=throughput,
            latency_mean=base_latency,
            latency_std=base_latency * 0.1,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=self.burst_tokens,
            dropped=dropped,
        )

from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class CacheSimulator(BaseComponentSimulator):
    """Models an in-memory key-value cache with bounded throughput and queue limits."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        hit_rate = min(1.0, max(0.0, float(self.config.get("hitRate", 0.8))))
        read_capacity = max(1.0, float(self.config.get("readCapacity", 10000)))
        write_capacity = max(1.0, float(self.config.get("writeCapacity", read_capacity * 0.5)))
        latency = max(0.1, float(self.config.get("latency", 1.0)))
        max_queue = max(100.0, float(self.config.get("maxQueue", 5000)))
        dt = max(time_step, 1e-6)

        # Cache hits are reads; cache misses incur a write/backfill cost
        effective_capacity = 1.0 / (
            (hit_rate / read_capacity) + ((1.0 - hit_rate) / max(write_capacity, read_capacity * 0.25))
        )
        effective_capacity = max(1.0, effective_capacity)

        utilization = arrival_rate / effective_capacity
        if arrival_rate > effective_capacity:
            overflow_rate = arrival_rate - effective_capacity
            new_depth = self.queue_depth + overflow_rate * dt
            if new_depth > max_queue:
                dropped = (new_depth - max_queue) / dt
                self.queue_depth = max_queue
            else:
                dropped = 0.0
                self.queue_depth = new_depth
            throughput = effective_capacity
        else:
            dropped = 0.0
            self.queue_depth = max(0.0, self.queue_depth - (effective_capacity - arrival_rate) * dt)
            throughput = arrival_rate

        queue_delay_ms = (self.queue_depth / effective_capacity) * 1000.0
        error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0

        return ComponentResult(
            throughput=throughput,
            latency_mean=latency + queue_delay_ms,
            latency_std=(latency + queue_delay_ms) * 0.1,
            error_rate=min(1.0, error_rate),
            utilization=min(1.0, utilization),
            queue_depth=self.queue_depth,
            dropped=dropped,
        )

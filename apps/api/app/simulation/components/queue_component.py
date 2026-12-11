from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class QueueSimulator(BaseComponentSimulator):
    """Models a bounded FIFO message queue / event streaming buffer."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        consumer_rate = max(1.0, float(self.config.get("consumerRate", 1000)))
        max_capacity = max(1.0, float(self.config.get("queueCapacity", self.config.get("maxQueue", 50000))))
        processing_latency = max(0.1, float(self.config.get("processingLatency", 5.0)))
        dt = max(time_step, 1e-6)

        incoming = arrival_rate * dt
        available_space = max(0.0, max_capacity - self.queue_depth)
        accepted = min(incoming, available_space)
        overflow = max(0.0, incoming - accepted)

        self.queue_depth += accepted
        consumed = min(self.queue_depth, consumer_rate * dt)
        self.queue_depth -= consumed

        throughput = consumed / dt
        dropped = overflow / dt
        error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0

        latency = processing_latency + (self.queue_depth / consumer_rate) * 1000.0
        utilization = max(arrival_rate / consumer_rate, self.queue_depth / max_capacity)

        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.25,
            error_rate=min(1.0, error_rate),
            utilization=min(1.0, utilization),
            queue_depth=self.queue_depth,
            dropped=dropped,
        )

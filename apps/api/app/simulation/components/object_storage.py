from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class ObjectStorageSimulator(BaseComponentSimulator):
    """
    Simulates Object Storage (e.g. AWS S3, Google Cloud Storage, Azure Blob).
    Models read/write IOPS, throughput throttling, and storage latency.
    """
    def __init__(self, config: dict[str, Any]):
        super().__init__(config)

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        read_capacity = float(self.config.get("readCapacity", 5000))
        write_capacity = float(self.config.get("writeCapacity", 2000))
        total_capacity = read_capacity + write_capacity
        latency = float(self.config.get("latency", self.config.get("baseLatency", 25.0)))
        failure_rate = float(self.config.get("failureRate", 0.0005))

        if arrival_rate > total_capacity:
            throughput = total_capacity
            dropped = arrival_rate - total_capacity
            error_rate = min(1.0, failure_rate + (dropped / arrival_rate))
            utilization = 1.0
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = failure_rate
            utilization = arrival_rate / max(total_capacity, 1.0)

        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.2,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped,
        )

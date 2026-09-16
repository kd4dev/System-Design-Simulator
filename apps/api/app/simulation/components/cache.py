from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class CacheSimulator(BaseComponentSimulator):
    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        hit_rate = self.config.get('hitRate', 0.8)
        read_capacity = self.config.get('readCapacity', 10000)
        latency = self.config.get('latency', 1.0)
        
        # In a real cache, hit portion has low latency, miss portion latency is determined downstream.
        # Here we just output the component result. Engine handles forwarding misses.
        
        utilization = arrival_rate / max(read_capacity, 1.0)
        
        # Simple queueing behavior if rate > capacity
        if arrival_rate > read_capacity:
            self.queue_depth += (arrival_rate - read_capacity) * time_step
        else:
            self.queue_depth = max(0.0, self.queue_depth - (read_capacity - arrival_rate) * time_step)
            
        throughput = arrival_rate
        
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.1,
            error_rate=0.0,
            utilization=min(1.0, utilization),
            queue_depth=self.queue_depth,
            dropped=0.0
        )

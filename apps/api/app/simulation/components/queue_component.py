from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class QueueSimulator(BaseComponentSimulator):
    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0
        
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        consumer_rate = self.config.get('consumerRate', 1000)
        processing_latency = self.config.get('processingLatency', 5.0)
        
        # Producer adds to queue, consumer removes from queue
        self.queue_depth += arrival_rate * time_step
        
        consumed = min(self.queue_depth, consumer_rate * time_step)
        self.queue_depth -= consumed
        
        throughput = consumed / time_step if time_step > 0 else 0
        
        latency = processing_latency
        if consumer_rate > 0:
            latency += (self.queue_depth / consumer_rate) * 1000
            
        utilization = arrival_rate / max(consumer_rate, 1)
        
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency,
            latency_std=latency * 0.3,
            error_rate=0.0,
            utilization=min(1.0, utilization),
            queue_depth=self.queue_depth,
            dropped=0.0
        )

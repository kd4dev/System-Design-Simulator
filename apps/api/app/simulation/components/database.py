import math
from typing import Any

from .base import BaseComponentSimulator, ComponentResult


class DatabaseSimulator(BaseComponentSimulator):
    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0
        
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        read_capacity = self.config.get('readCapacity', 1000)
        write_capacity = self.config.get('writeCapacity', 500)
        c = self.config.get('connectionLimit', 100)
        base_latency = self.config.get('baseLatency', 10.0)
        replication = self.config.get('replication', 0)
        
        # Replication adds capacity but adds latency
        total_capacity = read_capacity + write_capacity + (replication * 0.2 * read_capacity)
        latency_mean = base_latency + (replication * 2.0)
        
        service_rate = total_capacity / max(c, 1)
        
        # M/M/c queueing approximation
        rho = arrival_rate / max(total_capacity, 1)
        
        if rho >= 1.0:
            utilization = 1.0
            throughput = total_capacity
            self.queue_depth += (arrival_rate - total_capacity) * time_step
            queue_latency = (self.queue_depth / total_capacity) * 1000 if total_capacity > 0 else 1000
            error_rate = 0.05  # high load errors
            dropped = max(0.0, arrival_rate - total_capacity) * 0.05
        else:
            utilization = rho
            throughput = arrival_rate
            self.queue_depth = max(0.0, self.queue_depth - (total_capacity - arrival_rate) * time_step)
            
            # Simple Erlang C approximation for queueing delay
            if c > 1 and rho > 0.5:
                # Approximate probability of waiting
                p_wait = math.exp(-c * (1 - rho))
                queue_latency = p_wait * (1 / (service_rate * (1 - rho))) * 1000
            else:
                queue_latency = 0.0
                
            error_rate = 0.0
            dropped = 0.0
            
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency_mean + queue_latency,
            latency_std=latency_mean * 0.2 + queue_latency * 0.5,
            error_rate=error_rate,
            utilization=utilization,
            queue_depth=self.queue_depth,
            dropped=dropped
        )

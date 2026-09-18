import math

from app.simulation.components.base import BaseComponentSimulator, ComponentResult
from app.simulation.queueing import mmc_metrics


class ServiceSimulator(BaseComponentSimulator):
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        servers = self.config.get("replicas", 1)
        # capacity per server in req/s
        capacity_per_server = self.config.get("capacity", 100.0) 
        service_rate = capacity_per_server * servers
        
        base_latency = self.config.get("baseLatency", 50.0) / 1000.0 # to seconds
        
        utilization, avg_queue, avg_wait = mmc_metrics(arrival_rate, capacity_per_server, servers)
        
        error_rate = 0.0
        dropped = 0.0
        
        if utilization >= 1.0:
            dropped = arrival_rate - service_rate
            throughput = service_rate
            error_rate = dropped / arrival_rate if arrival_rate > 0 else 0
            avg_wait = 5.0 # Max timeout
            avg_queue = float(self.config.get("maxQueue", 1000.0))
        else:
            throughput = arrival_rate
            if math.isinf(avg_queue) or math.isnan(avg_queue):
                avg_queue = float(self.config.get("maxQueue", 1000.0))
            if math.isinf(avg_wait) or math.isnan(avg_wait):
                avg_wait = 5.0
            
        latency = base_latency + avg_wait
        
        return ComponentResult(
            throughput=throughput,
            latency_mean=latency * 1000, # ms
            latency_std=latency * 0.1 * 1000,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=avg_queue,
            dropped=dropped
        )

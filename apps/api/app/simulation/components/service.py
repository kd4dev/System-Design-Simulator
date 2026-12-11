import math

from app.simulation.components.base import BaseComponentSimulator, ComponentResult
from app.simulation.queueing import mmc_metrics


class ServiceSimulator(BaseComponentSimulator):
    """
    Simulates a compute service / microservice / server.
    Models M/M/c queueing with multiple replicas and per-instance capacity.
    """
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        servers = int(self.config.get("replicas", self.config.get("instances", 1)))
        servers = max(1, servers)

        # Capacity per server in req/s
        capacity_per_server = float(
            self.config.get("requestsPerSecCapacity", self.config.get("capacity", 1000.0))
        )
        capacity_per_server = max(1.0, capacity_per_server)
        service_rate = capacity_per_server * servers

        base_latency = float(
            self.config.get("avgProcessingTime", self.config.get("baseLatency", 20.0))
        ) / 1000.0  # seconds

        intrinsic_failure_rate = float(self.config.get("failureRate", 0.001))

        utilization, avg_queue, avg_wait = mmc_metrics(arrival_rate, capacity_per_server, servers)

        dropped = 0.0
        if utilization >= 1.0:
            dropped = max(0.0, arrival_rate - service_rate)
            throughput = service_rate
            load_error = dropped / arrival_rate if arrival_rate > 0 else 0.0
            error_rate = min(1.0, intrinsic_failure_rate + load_error)
            avg_wait = 5.0  # timeout penalty
            avg_queue = float(self.config.get("maxQueue", 1000.0))
        else:
            throughput = arrival_rate
            error_rate = intrinsic_failure_rate
            if math.isinf(avg_queue) or math.isnan(avg_queue):
                avg_queue = float(self.config.get("maxQueue", 1000.0))
            if math.isinf(avg_wait) or math.isnan(avg_wait):
                avg_wait = 5.0

        latency = base_latency + avg_wait

        return ComponentResult(
            throughput=throughput,
            latency_mean=latency * 1000.0,  # ms
            latency_std=latency * 0.1 * 1000.0,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=avg_queue,
            dropped=dropped,
        )

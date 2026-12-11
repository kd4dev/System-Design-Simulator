from typing import Any

from app.simulation.queueing import mmc_metrics

from .base import BaseComponentSimulator, ComponentResult


class DatabaseSimulator(BaseComponentSimulator):
    """Models a database with separate read/write pools, read replicas, and M/M/c connection pooling."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        read_capacity = max(1.0, float(self.config.get("readCapacity", 1000)))
        write_capacity = max(1.0, float(self.config.get("writeCapacity", 500)))
        connections = max(1, int(self.config.get("connectionLimit", 100)))
        base_latency = max(0.1, float(self.config.get("baseLatency", 10.0)))
        read_ratio = min(0.99, max(0.01, float(self.config.get("readRatio", 0.8))))
        max_queue = max(100.0, float(self.config.get("maxQueue", 2000)))
        dt = max(time_step, 1e-6)

        raw_repl = self.config.get("replication", 0)
        if isinstance(raw_repl, bool):
            replication = 1.0 if raw_repl else 0.0
        elif isinstance(raw_repl, (int, float)):
            replication = max(0.0, float(raw_repl))
        elif isinstance(raw_repl, str) and raw_repl.lower() in ("true", "yes", "master-slave", "cluster"):
            replication = 1.0
        else:
            replication = 0.0

        # Read replicas scale read throughput; replication adds minor write-sync latency
        effective_read_cap = read_capacity * (1.0 + replication * 0.8)
        total_capacity = 1.0 / ((read_ratio / effective_read_cap) + ((1.0 - read_ratio) / write_capacity))
        latency_mean = base_latency + (replication * 1.5)

        per_conn_rate = total_capacity / connections
        utilization, avg_queue, avg_wait = mmc_metrics(arrival_rate, per_conn_rate, connections)

        if utilization >= 1.0:
            throughput = total_capacity
            overflow = (arrival_rate - total_capacity) * dt
            new_depth = self.queue_depth + overflow
            if new_depth > max_queue:
                dropped = (new_depth - max_queue) / dt
                self.queue_depth = max_queue
            else:
                dropped = 0.0
                self.queue_depth = new_depth
            queue_latency_ms = (self.queue_depth / total_capacity) * 1000.0
            error_rate = min(1.0, 0.02 + (dropped / arrival_rate if arrival_rate > 0 else 0.0))
        else:
            throughput = arrival_rate
            dropped = 0.0
            self.queue_depth = max(0.0, self.queue_depth - (total_capacity - arrival_rate) * dt)
            queue_latency_ms = min(5000.0, avg_wait * 1000.0)
            error_rate = 0.0

        return ComponentResult(
            throughput=throughput,
            latency_mean=latency_mean + queue_latency_ms,
            latency_std=latency_mean * 0.15 + queue_latency_ms * 0.3,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=max(self.queue_depth, avg_queue if avg_queue != float("inf") else self.queue_depth),
            dropped=dropped,
        )

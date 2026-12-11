from typing import Any

from app.simulation.queueing import mmc_metrics

from .base import BaseComponentSimulator, ComponentResult


class CircuitBreakerSimulator(BaseComponentSimulator):
    """Models a failure-isolating circuit breaker with closed/open/half-open transitions."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.is_open = False
        self.open_elapsed = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        capacity = max(1.0, float(self.config.get("maxThroughput", 20000)))
        failure_threshold = min(1.0, max(0.01, float(self.config.get("failureThreshold", 0.5))))
        recovery_timeout = max(1.0, float(self.config.get("recoveryTimeout", 10.0)))
        base_latency = max(0.1, float(self.config.get("baseLatency", 0.5)))

        utilization = arrival_rate / capacity
        if self.is_open:
            self.open_elapsed += time_step
            if self.open_elapsed >= recovery_timeout:
                self.is_open = False
                self.open_elapsed = 0.0
            else:
                return ComponentResult(
                    throughput=0.0,
                    latency_mean=base_latency,
                    latency_std=0.1,
                    error_rate=1.0,
                    utilization=min(1.0, utilization),
                    queue_depth=0.0,
                    dropped=arrival_rate,
                )

        # Trip open if overload exceeds failure threshold
        overload_ratio = max(0.0, (arrival_rate - capacity) / arrival_rate) if arrival_rate > 0 else 0.0
        if overload_ratio > failure_threshold:
            self.is_open = True
            self.open_elapsed = 0.0
            return ComponentResult(
                throughput=capacity,
                latency_mean=base_latency,
                latency_std=0.2,
                error_rate=overload_ratio,
                utilization=1.0,
                queue_depth=0.0,
                dropped=arrival_rate - capacity,
            )

        throughput = min(arrival_rate, capacity)
        dropped = max(0.0, arrival_rate - capacity)
        error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0
        return ComponentResult(
            throughput=throughput,
            latency_mean=base_latency,
            latency_std=base_latency * 0.1,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped,
        )


class ServerlessSimulator(BaseComponentSimulator):
    """Models serverless compute (AWS Lambda / Cloud Functions) with concurrency caps and cold starts."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.prev_arrival = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        concurrency_limit = max(1.0, float(self.config.get("concurrencyLimit", 1000)))
        exec_latency = max(1.0, float(self.config.get("avgProcessingTime", 45.0)))
        cold_start_ms = max(0.0, float(self.config.get("coldStartLatency", 250.0)))

        # Approximate max RPS from concurrency / avg execution seconds
        max_rps = concurrency_limit / max(exec_latency / 1000.0, 0.001)
        surge = max(0.0, arrival_rate - self.prev_arrival)
        cold_fraction = min(1.0, surge / max(arrival_rate, 1.0)) * 0.25 if arrival_rate > 0 else 0.0
        self.prev_arrival = arrival_rate

        effective_latency = exec_latency + cold_fraction * cold_start_ms
        if arrival_rate > max_rps:
            throughput = max_rps
            dropped = arrival_rate - max_rps
            error_rate = dropped / arrival_rate
            utilization = 1.0
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            utilization = arrival_rate / max(max_rps, 1.0)

        return ComponentResult(
            throughput=throughput,
            latency_mean=effective_latency,
            latency_std=effective_latency * 0.2,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped,
        )


class SearchClusterSimulator(BaseComponentSimulator):
    """Models an Elasticsearch / full-text search cluster across shards."""

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        shards = max(1, int(self.config.get("shards", 5)))
        per_shard_cap = max(1.0, float(self.config.get("queryThroughput", 600)))
        index_latency = max(1.0, float(self.config.get("indexLatency", 15.0)))

        total_cap = shards * per_shard_cap
        utilization, avg_queue, avg_wait = mmc_metrics(arrival_rate, per_shard_cap, shards)
        if utilization >= 1.0:
            throughput = total_cap
            dropped = max(0.0, arrival_rate - total_cap)
            error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0
            wait_ms = 500.0
            q_depth = float(self.config.get("maxQueue", 500.0))
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            wait_ms = min(2000.0, avg_wait * 1000.0)
            q_depth = 0.0 if avg_queue == float("inf") else avg_queue

        return ComponentResult(
            throughput=throughput,
            latency_mean=index_latency + wait_ms,
            latency_std=(index_latency + wait_ms) * 0.15,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=q_depth,
            dropped=dropped,
        )


class AuthServiceSimulator(BaseComponentSimulator):
    """Models an Auth / Identity Provider verifying tokens with key caching."""

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        capacity = max(1.0, float(self.config.get("tokenCapacity", 5000)))
        key_cache_hit = min(1.0, max(0.0, float(self.config.get("keyCacheHitRate", 0.9))))
        base_latency = max(0.5, float(self.config.get("baseLatency", 8.0)))

        effective_latency = base_latency * (0.4 * key_cache_hit + 1.5 * (1.0 - key_cache_hit))
        if arrival_rate > capacity:
            throughput = capacity
            dropped = arrival_rate - capacity
            error_rate = dropped / arrival_rate
            utilization = 1.0
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = 0.0
            utilization = arrival_rate / capacity

        return ComponentResult(
            throughput=throughput,
            latency_mean=effective_latency,
            latency_std=effective_latency * 0.15,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped,
        )


class NotificationServiceSimulator(BaseComponentSimulator):
    """Models an async notification gateway (email/SMS/push) with batching throughput limits."""

    def __init__(self, config: dict[str, Any]):
        super().__init__(config)
        self.queue_depth = 0.0

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        delivery_rate = max(1.0, float(self.config.get("deliveryThroughput", 2000)))
        provider_latency = max(1.0, float(self.config.get("providerLatency", 35.0)))
        max_buffer = max(100.0, float(self.config.get("maxBuffer", 25000)))
        dt = max(time_step, 1e-6)

        incoming = arrival_rate * dt
        accepted = min(incoming, max(0.0, max_buffer - self.queue_depth))
        overflow = max(0.0, incoming - accepted)
        self.queue_depth += accepted
        sent = min(self.queue_depth, delivery_rate * dt)
        self.queue_depth -= sent

        throughput = sent / dt
        dropped = overflow / dt
        error_rate = dropped / arrival_rate if arrival_rate > 0 else 0.0
        return ComponentResult(
            throughput=throughput,
            latency_mean=provider_latency + (self.queue_depth / delivery_rate) * 1000.0,
            latency_std=provider_latency * 0.25,
            error_rate=error_rate,
            utilization=min(1.0, arrival_rate / delivery_rate),
            queue_depth=self.queue_depth,
            dropped=dropped,
        )


class DNSSimulator(BaseComponentSimulator):
    """Models a global DNS resolver with TTL caching and low lookup latency."""

    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        lookup_latency = max(0.2, float(self.config.get("lookupLatency", 3.0)))
        failure_rate = min(1.0, max(0.0, float(self.config.get("failureRate", 0.0001))))
        capacity = max(1000.0, float(self.config.get("capacity", 100000)))

        if arrival_rate > capacity:
            throughput = capacity
            dropped = arrival_rate - capacity
            error_rate = min(1.0, failure_rate + dropped / arrival_rate)
            utilization = 1.0
        else:
            throughput = arrival_rate
            dropped = 0.0
            error_rate = failure_rate
            utilization = arrival_rate / capacity

        return ComponentResult(
            throughput=throughput,
            latency_mean=lookup_latency,
            latency_std=lookup_latency * 0.15,
            error_rate=error_rate,
            utilization=min(1.0, utilization),
            queue_depth=0.0,
            dropped=dropped,
        )

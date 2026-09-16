# Simulation Engine Documentation

## Overview

The System Design Simulator uses a **queueing-theory-based simulation engine** to model distributed system behavior. This is not a full discrete-event simulation; it is a predictive model suitable for educational purposes and architecture capacity planning.

## Mathematical Model

### M/M/c Queue

Each component is modeled as an M/M/c queue:
- **M** — Markovian (Poisson) arrivals
- **M** — Markovian (exponential) service times
- **c** — Number of servers (instances/replicas/connections)

For a single-server system (M/M/1):
- Utilization: ρ = λ/μ
- Average queue length: Lq = ρ² / (1 - ρ)
- Average wait time: Wq = Lq / λ

### Erlang-C Formula

For multi-server systems, the probability that a request must wait:

```
P(wait) = C(c, A) = (A^c / c!) * (1 / (1 - A/c)) / Σ(k=0 to c-1)(A^k / k!) + (A^c / c!) * (1 / (1 - A/c))
```

Where:
- A = λ/μ (traffic intensity)
- c = number of servers
- λ = arrival rate
- μ = service rate per server

### Little's Law

L = λW — the average number in the system equals the arrival rate times the average time in the system.

## Simulation Loop

1. **Traffic Generation** — At each time step, generate requests based on the configured traffic pattern
2. **Graph Traversal** — Process nodes in topological order through the architecture graph
3. **Component Processing** — At each node, compute arrival rate, service rate, and utilization
4. **Traffic Distribution** — Forward processed requests to downstream nodes
5. **Metrics Collection** — Record per-node and aggregate metrics

### Time Stepping

Default time step: Δt = 0.1 seconds

At each step:
- Current traffic rate is computed from the traffic pattern
- Small Gaussian noise (σ = 2% of rate) added for realism
- Requests flow through the directed graph

### Traffic Patterns

| Pattern | Behavior |
|---------|----------|
| Constant | Fixed rate throughout duration |
| Ramp | Linear increase from start_rate to end_rate |
| Burst | Periodic bursts: base_rate with burst_rate spikes |
| Spike | Sudden spike at spike_at time |
| Custom | User-defined segments with arbitrary rates |

## Component Behaviors

### Service/Microservice
- M/M/c queue with configurable instances
- Service rate = requestsPerSecCapacity per instance
- When saturated (ρ ≥ 1): drops excess requests, error_rate proportional to overflow

### Database (PostgreSQL/MySQL/MongoDB)
- M/M/c queue where c = connectionLimit
- Higher base latency (5-15ms)
- Replication: +20% capacity, +2ms latency

### Cache (Redis)
- Splits traffic by hitRate
- Hits: served at cache latency (1-2ms)
- Misses: forwarded to downstream nodes
- Only miss traffic propagates through the graph

### CDN
- Similar to cache: splits by cacheHitRate
- Hits served at edge (1-2ms latency)
- Misses forwarded to origin

### Load Balancer
- Passthrough with minimal latency (0.5ms)
- Distributes traffic evenly to downstream
- Drops excess if arrival > maxConnections

### API Gateway
- Rate limiting: drops if arrival > rateLimitPerSecond
- Additional latency for auth (+1ms) and logging (+0.5ms)

### Message Queue (Kafka)
- Absorbs bursts: if arrival > consumerRate, queue grows
- Throughput = min(arrival, consumerRate)
- Latency increases with queue depth

## Deterministic Mode

Setting a `seed` in simulation config ensures reproducible results:
- NumPy random generator seeded with the provided value
- Same architecture + config + seed → same results
- Useful for debugging and scenario comparison

## Bottleneck Detection

After simulation, bottlenecks are detected based on:

| Condition | Severity | Threshold |
|-----------|----------|-----------|
| CPU/Utilization | Critical | > 95% |
| CPU/Utilization | Warning | > 80% |
| Queue Growth | Warning | max_queue > 100 |
| Error Rate | Critical | > 5% |
| Error Rate | Warning | > 1% |

Each bottleneck includes:
- **Reason** — Why the component is a bottleneck
- **Impact** — How it affects the system
- **Mitigation** — Suggested improvements

## Assumptions and Limitations

1. **Steady-state approximation** — Metrics are computed assuming quasi-steady-state at each time step
2. **No network simulation** — Inter-component network latency is not modeled separately
3. **Simplified load balancing** — Traffic is distributed evenly (no weighted routing)
4. **No persistent state** — Components don't maintain state between time steps (except queues)
5. **Gaussian noise** — Latency noise is Gaussian; real systems have heavier tails
6. **No cascading failures** — A saturated component doesn't trigger upstream failures
7. **Approximate pricing** — Cost estimates use static pricing tables, not live API data

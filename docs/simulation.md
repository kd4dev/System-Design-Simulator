# Simulation Engine Documentation

## Overview

The **System Design Simulator** uses a mathematical, queueing-theory-based predictive simulation engine. It traverses the user's architecture graph using **NetworkX**, evaluating traffic propagation (including weighted edge splits), component saturation, queueing delays, bounded queue drops, error rates, and bottlenecks tick-by-tick across time.

---

## Mathematical Model

### 1. M/M/c Queueing Model & Overflow-Safe Erlang-C

Components with finite parallel processing resources (Microservices, Servers, Workers, Containers, Databases, Search Shards) are modeled as M/M/c queues:
- **M** (Markovian Arrival): Arrival rate $\lambda$ (requests/sec).
- **M** (Markovian Service): Service rate $\mu$ per server/worker/connection.
- **c** (Servers / Capacity): Replicas, instances, shards, or connection pool workers.

To prevent factorial overflow for high replica or connection counts ($c > 170$), `app/simulation/queueing.py` computes Erlang-C using the iterative Erlang-B recurrence:

$$B(0, A) = 1, \quad B(k, A) = \frac{A \cdot B(k-1, A)}{k + A \cdot B(k-1, A)}$$

$$C(c, A) = \frac{c \cdot B(c, A)}{c - A \cdot (1 - B(c, A))}$$

- **Mean Queue Length**: $L_q = C(c, A) \cdot \frac{\rho}{1 - \rho}$
- **Mean Waiting Time (Little's Law)**: $W_q = \frac{L_q}{\lambda}$

### 2. Stateful Token Bucket (Rate Limiter)

`RateLimiterSimulator` maintains burst token state (`burst_tokens`) across time steps:
- Sustained refill rate: `rateLimitPerSecond` ($r$ req/s)
- Burst capacity reserve: `burstCapacity` ($B$ tokens)
- When arrival rate $\le r$, spare capacity refills `burst_tokens` up to $B$.
- When arrival rate $> r$, excess requests draw from `burst_tokens`; requests exceeding $r \cdot \Delta t + \text{burst\_tokens}$ are dropped and reflected in `error_rate`.

### 3. Bounded FIFO Queues & Harmonic Read/Write Database Pools

- **Message Queues / Kafka / Notification Services** enforce `queueCapacity` / `maxBuffer`: when incoming volume exceeds remaining buffer space, overflow requests are dropped and counted in `dropped` and `error_rate`.
- **Databases** (`PostgreSQL`, `MySQL`, `MongoDB`) scale read capacity with read replicas (`replication`) while keeping write capacity bounded by the primary node, combining read/write limits harmonically based on `readRatio` and queueing across `connectionLimit` using M/M/c.
- **Caches & CDNs** evaluate `hitRate` / `cacheHitRate` and capacity limits internally, forwarding only cache misses (`throughput * (1 - hitRate)`) downstream.

### 4. Weighted Edge Routing & System-Wide Metrics

- **Edge Weights**: Outgoing edges from any node can specify `config.trafficPercentage` (or `weight`). When omitted, traffic splits equally across outgoing edges. Each snapshot records `edges[edgeId] = { rps, utilization }` so the UI renders live RPS badges and utilization heat colors.
- **System-Wide Aggregation** (`MetricsCollector.summarize()`):
  - `total_requests`, `avg_throughput`, and `peak_throughput` measure true system ingress rather than summing per-hop throughput across components.
  - `avg_latency` and percentiles (`p50`/`p90`/`p95`/`p99`) measure critical-path end-to-end latency across traversed paths rather than averaging zero-latency clients with backend stores.
- **Cyclic Graphs**: `ValidationService` warns on cycles and self-loops; `SimulationEngine` resolves cyclic graphs using BFS traversal from entry points.

---

## Component Simulation Profiles (25 Components)

| Component Type | Model / Strategy | Key Simulation Behavior |
|---|---|---|
| **Client** | Ingress Source | Generates `constant`, `ramp`, `spike`, `burst`, or `custom` load profiles |
| **DNS Resolver** | Global Resolver | Low lookup latency (`lookupLatency`) and high resolver capacity |
| **API Gateway** | Throttling Proxy | Enforces `rateLimitPerSecond` plus auth/logging latency overhead |
| **Load Balancer / Reverse Proxy** | Flow Distributor | Forwards up to `maxConnections` with low routing overhead |
| **CDN** | Edge Caching Layer | Capacity scales with `edgeLocations`; forwards misses downstream |
| **Server / Microservice / Worker / Container** | M/M/c Queue | Multi-replica scaling via Erlang-C; drops excess above capacity |
| **Lambda / Serverless** | Concurrency + Cold Start | Caps concurrent executions; applies cold-start penalties on traffic surges |
| **Auth Service** | Identity Provider | Models token verification capacity and `keyCacheHitRate` fast-path |
| **PostgreSQL / MySQL / MongoDB** | Harmonic Read/Write M/M/c | Read replicas scale reads; connection pool queueing via Erlang-C |
| **Object Storage** | Blob Store | Models combined read/write IOPS throttling and transfer latency |
| **Elasticsearch** | Sharded Search Cluster | Scales throughput by `shards` using M/M/c queueing |
| **Redis / Cache** | Bounded Hit/Miss Cache | Enforces read/write capacity and queue limits; forwards misses downstream |
| **Rate Limiter** | Stateful Token Bucket | Sustains `rateLimitPerSecond` and absorbs spikes with `burstCapacity` |
| **Circuit Breaker** | Trip Switch | Trips open when overload exceeds `failureThreshold` and recovers after `recoveryTimeout` |
| **Kafka / Message Queue** | Bounded FIFO Buffer | Buffers spikes up to `queueCapacity`, drains at `consumerRate`, drops overflow |
| **Notification Service** | Async Dispatch Buffer | Models provider latency and bounded batch delivery throughput |
| **External API** | Rate-Capped Dependency | Enforces third-party quota and intrinsic `errorRate` |

---

## Bottleneck Detection

`BottleneckDetector` inspects per-node summary metrics and flags:
- **High Utilization** (`avg_utilization > 0.85` medium, `> 0.95` high)
- **Queue Growth** (`max_queue_depth > 50` medium, `> 150` high)
- **Elevated Request Failures** (`avg_error_rate > 0.05` medium, `> 0.15` high)

---

## Deterministic Seeding

Providing an integer `seed` seeds NumPy's `default_rng(seed)` so repeated runs of the same topology and traffic parameters produce reproducible results.

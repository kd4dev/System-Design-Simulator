# Database Schema & Persistence

## Overview

The System Design Simulator uses **MongoDB Atlas** for document persistence with the official asynchronous PyMongo driver (`AsyncMongoClient`). Relational SQL databases, Alembic migrations, and SQLAlchemy have been replaced with a native, schema-validated document model.

## Collections

### 1. `projects`

Stores user system design projects, canvas state (nodes, edges), and settings. *(Pre-built templates are served in-memory from `app/services/templates.py` and cloned into `projects` when used.)*

#### Indexes
- `{ user_id: 1, updated_at: -1 }`: Optimizes user project listing and sorting.
- `{ updated_at: -1 }`: Optimizes global project sorting.

#### Document Schema Example
```json
{
  "_id": ObjectId("6651234567890abcdef12345"),
  "name": "E-Commerce Microservices",
  "description": "High-availability order processing architecture",
  "user_id": "user_2test123456789clerk",
  "architecture": {
    "schemaVersion": "1.0",
    "nodes": [
      {
        "id": "client-1",
        "type": "client",
        "label": "Web Client",
        "position": { "x": 100, "y": 200 },
        "config": {
          "requestsPerSecond": 1000,
          "trafficPattern": "constant",
          "duration": 60
        },
        "data": {
          "label": "Web Client",
          "componentType": "client",
          "config": {
            "requestsPerSecond": 1000,
            "trafficPattern": "constant",
            "duration": 60
          }
        }
      },
      {
        "id": "rate-limiter-1",
        "type": "rate-limiter",
        "label": "Edge Rate Limiter",
        "position": { "x": 300, "y": 200 },
        "config": {
          "rateLimitPerSecond": 5000,
          "burstCapacity": 1000,
          "baseLatency": 1.0
        },
        "data": {
          "label": "Edge Rate Limiter",
          "componentType": "rate-limiter",
          "config": {
            "rateLimitPerSecond": 5000,
            "burstCapacity": 1000,
            "baseLatency": 1.0
          }
        }
      }
    ],
    "edges": [
      {
        "id": "e-client-rl",
        "source": "client-1",
        "target": "rate-limiter-1",
        "sourceHandle": null,
        "targetHandle": null,
        "config": {}
      }
    ],
    "settings": {
      "trafficPattern": { "type": "constant", "rate": 1000 },
      "duration": 60,
      "timeStep": 0.1,
      "seed": 42
    },
    "metadata": {}
  },
  "settings": {},
  "created_at": "2026-12-11T12:00:00Z",
  "updated_at": "2026-12-11T12:05:00Z"
}
```

### 2. `simulations`

Stores historical simulation executions, captured metrics, bottlenecks, and per-component performance statistics.

#### Indexes
- `{ project_id: 1, user_id: 1, created_at: -1 }`: Optimizes user-scoped project simulation history lookups and sorting.
- `{ user_id: 1, created_at: -1 }`: Optimizes user simulation auditing and listing.

#### Document Schema Example
```json
{
  "_id": ObjectId("6651234567890abcdef67890"),
  "project_id": "6651234567890abcdef12345",
  "user_id": "user_2test123456789clerk",
  "name": "Run Constant (1000 rps)",
  "status": "completed",
  "config": {
    "trafficPattern": "constant",
    "duration": 60,
    "rate": 1000,
    "seed": 42
  },
  "architecture_snapshot": { "...": "..." },
  "results": {
    "summary_metrics": {
      "total_snapshots": 601,
      "total_requests": 60000,
      "avg_throughput": 1000.0,
      "peak_throughput": 1045.2,
      "avg_latency": 24.5,
      "p50_latency": 23.8,
      "p90_latency": 41.0,
      "p95_latency": 48.2,
      "p99_latency": 65.4,
      "overall_error_rate": 0.0031
    },
    "bottlenecks": [
      {
        "node_id": "db-1",
        "node_label": "PostgreSQL Database",
        "severity": "high",
        "reason": "High utilization (94.0%)",
        "impact": "Increased latency and potential dropped requests",
        "mitigation": "Scale up/out or add caching"
      }
    ],
    "node_metrics": { "...": "..." },
    "time_series": [
      {
        "timestamp": 0.0,
        "nodes": { "...": "..." },
        "edges": { "...": "..." }
      }
    ]
  },
  "created_at": "2026-12-11T12:05:00Z",
  "started_at": "2026-12-11T12:05:00Z",
  "completed_at": "2026-12-11T12:05:01Z"
}
```

## Security & Isolation

- Every document enforces ownership by storing Clerk's verified user ID in `user_id`.
- The repository and service layers (`app/repositories/project.py`, `app/repositories/simulation.py`, `app/services/project.py`) verify ownership on every operation.
- Deleting a project cascades via `SimulationRepository.delete_by_project` so no orphaned simulation history records remain.
- Users can never query, modify, or simulate projects owned by another user ID.

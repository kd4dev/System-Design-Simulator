# Database Schema & Persistence

## Overview

The System Design Simulator uses **MongoDB Atlas** for document persistence with the official asynchronous PyMongo driver (`AsyncMongoClient`). Relational SQL databases, Alembic migrations, and SQLAlchemy have been replaced with a native, schema-validated document model.

## Collections

### 1. `projects`

Stores user system design projects, canvas state (nodes, edges), settings, and templates.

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
        "type": "architectureNode",
        "position": { "x": 100, "y": 200 },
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
        "type": "architectureNode",
        "position": { "x": 300, "y": 200 },
        "data": {
          "label": "Edge Rate Limiter",
          "componentType": "rate-limiter",
          "config": {
            "rateLimit": 2000,
            "burstCapacity": 500,
            "latency": 2
          }
        }
      }
    ],
    "edges": [
      {
        "id": "e-client-rl",
        "source": "client-1",
        "target": "rate-limiter-1"
      }
    ],
    "settings": {}
  },
  "settings": {},
  "is_template": false,
  "template_category": null,
  "created_at": "2026-10-26T12:00:00Z",
  "updated_at": "2026-10-26T12:05:00Z"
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
  "name": "Baseline Load Test (1000 RPS)",
  "status": "completed",
  "config": {
    "duration": 60,
    "step_size": 1.0,
    "warmup_duration": 5.0
  },
  "architecture_snapshot": { ... },
  "summary_metrics": {
    "total_requests": 60000,
    "successful_requests": 59400,
    "failed_requests": 600,
    "avg_latency_ms": 24.5,
    "p95_latency_ms": 48.2,
    "p99_latency_ms": 110.0,
    "peak_throughput_rps": 995.0,
    "error_rate": 0.01
  },
  "bottlenecks": [
    {
      "node_id": "database-1",
      "severity": "high",
      "metric": "utilization",
      "threshold": 0.85,
      "actual_value": 0.94,
      "recommendation": "Add a Redis cache in front of database-1 or increase read replicas."
    }
  ],
  "node_metrics": { ... },
  "time_series": [ ... ],
  "created_at": "2026-10-26T12:05:00Z",
  "started_at": "2026-10-26T12:05:00Z",
  "completed_at": "2026-10-26T12:05:01Z"
}
```

## Security & Isolation

- Every document enforces ownership by storing Clerk's verified user ID in `user_id`.
- The repository and service layers (`app/repositories/project.py`, `app/repositories/simulation.py`, `app/services/project.py`) verify ownership on every operation.
- Deleting a project cascades via `SimulationRepository.delete_by_project` so no orphaned simulation history records remain.
- Users can never query, modify, or simulate projects owned by another user ID.

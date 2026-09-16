# Database Schema

## Overview

PostgreSQL 16 with JSONB columns for flexible architecture storage. The schema follows a simple relational design with JSONB for complex nested data (architectures, simulation results).

## Entity Relationship

```
users
  ├── projects (1:N)
  │     ├── simulations (1:N)
  │     │     └── simulation_results (1:1)
  │     └── cost_estimates (1:N)
  └── simulations (1:N, via user_id)
```

## Tables

### users
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK, default gen_random_uuid() |
| email | VARCHAR | UNIQUE, NOT NULL, indexed |
| username | VARCHAR | UNIQUE, NOT NULL, indexed |
| hashed_password | VARCHAR | NOT NULL |
| is_active | BOOLEAN | NOT NULL, default true |
| created_at | TIMESTAMPTZ | NOT NULL, default now() |
| updated_at | TIMESTAMPTZ | NOT NULL, default now() |

### projects
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| user_id | UUID | FK → users.id, CASCADE, indexed |
| name | VARCHAR | NOT NULL |
| description | VARCHAR | nullable |
| architecture | JSONB | NOT NULL, default {} |
| settings | JSONB | NOT NULL, default {} |
| is_template | BOOLEAN | default false |
| template_category | VARCHAR | nullable |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

The `architecture` JSONB column stores the canonical architecture definition:
```json
{
  "schemaVersion": "1.0",
  "nodes": [...],
  "edges": [...],
  "settings": {...},
  "metadata": {...}
}
```

### simulations
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| project_id | UUID | FK → projects.id, CASCADE, indexed |
| user_id | UUID | FK → users.id, CASCADE, indexed |
| name | VARCHAR | NOT NULL |
| status | VARCHAR | NOT NULL, default 'queued' |
| config | JSONB | NOT NULL |
| architecture_snapshot | JSONB | NOT NULL (frozen copy at sim time) |
| created_at | TIMESTAMPTZ | NOT NULL |
| started_at | TIMESTAMPTZ | nullable |
| completed_at | TIMESTAMPTZ | nullable |

### simulation_results
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| simulation_id | UUID | FK → simulations.id, CASCADE, indexed |
| summary_metrics | JSONB | NOT NULL |
| time_series | JSONB | NOT NULL (array of snapshots) |
| node_metrics | JSONB | NOT NULL (per-node metrics) |
| bottlenecks | JSONB | NOT NULL (detected bottlenecks) |
| created_at | TIMESTAMPTZ | NOT NULL |

### cost_estimates
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK |
| project_id | UUID | FK → projects.id, CASCADE, indexed |
| user_id | UUID | FK → users.id, CASCADE |
| provider | VARCHAR | NOT NULL |
| architecture_snapshot | JSONB | NOT NULL |
| line_items | JSONB | NOT NULL |
| total_monthly_cost | FLOAT | NOT NULL |
| total_yearly_cost | FLOAT | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

## Migrations

Using Alembic for database migrations:

```bash
# Run all migrations
alembic upgrade head

# Check current version
alembic current

# Create new migration
alembic revision --autogenerate -m "description"

# Rollback one step
alembic downgrade -1
```

## Design Decisions

1. **JSONB for architectures** — Architecture definitions are complex nested structures. Normalizing every node/edge into relational tables would create unnecessary joins without query benefit. JSONB allows efficient storage and supports PostgreSQL's JSONB operators for future queries.

2. **Architecture snapshots in simulations** — Each simulation stores a frozen copy of the architecture at simulation time, ensuring results remain valid even if the architecture is later modified.

3. **CASCADE deletes** — Deleting a user cascades to projects, simulations, and results. Deleting a project cascades to its simulations.

4. **UUID primary keys** — UUIDs prevent enumeration attacks and simplify distributed scenarios.

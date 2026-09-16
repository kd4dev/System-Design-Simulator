# System Design Simulator

**Interactive Architecture Builder, Traffic Simulator, Performance Analyzer & Cloud Cost Estimator**

A production-quality web application for designing distributed-system architectures, simulating traffic, analyzing performance bottlenecks, estimating cloud costs, and learning system-design concepts.

---

## Features

- **Architecture Editor** — Drag-and-drop 19+ component types (services, databases, caches, queues, CDNs) onto a React Flow canvas
- **Traffic Simulation** — Queueing-theory-based engine (M/M/c queues, Erlang-C, Little's Law) with constant, ramp, burst, and spike patterns
- **Real-Time Dashboard** — Live metrics streaming via WebSockets: throughput, latency percentiles, error rates, utilization
- **Bottleneck Detection** — Automated analysis with explanations and mitigation suggestions
- **Scenario Comparison** — Clone and compare simulation configurations side-by-side
- **Cloud Cost Estimation** — AWS cost estimates with per-component breakdown
- **Templates** — 6 pre-built architectures (video streaming, ride sharing, messaging, social media, e-commerce, video platform)
- **Import/Export** — JSON and YAML support with schema versioning
- **Report Generation** — PDF reports with architecture summary, metrics, bottlenecks, and recommendations
- **Learning Module** — Educational content linked to architecture components

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS v4, React Flow v12, Zustand, Recharts |
| Backend | Python, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic |
| Simulation | NumPy, SciPy, NetworkX |
| Database | PostgreSQL 16 |
| Cache/Broker | Redis 7 |
| Workers | Celery |
| Infrastructure | Docker, Docker Compose, Nginx |
| CI | GitHub Actions |

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 22+ & pnpm (for local frontend development)
- Python 3.12+ (for local backend development)

### 1. Clone and configure

```bash
git clone https://github.com/kd4dev/System-Design-Simulator.git
cd System-Design-Simulator
cp .env.example .env
```

> **Important:** Generate a real JWT secret for the `JWT_SECRET` variable:
> ```bash
> python3 -c "import secrets; print(secrets.token_urlsafe(64))"
> ```

### 2. Start with Docker Compose

```bash
docker compose up --build
```

This starts:
- **PostgreSQL** on port 5432
- **Redis** on port 6379
- **FastAPI API** on port 8000
- **Celery Worker** for background simulations
- **Next.js Frontend** on port 3000

### 3. Run database migrations

```bash
docker compose exec api alembic upgrade head
```

### 4. Access the application

- Frontend: http://localhost:3000
- API docs: http://localhost:8000/docs
- API health: http://localhost:8000/health

---

## Local Development (without Docker)

### Backend

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"

# Start PostgreSQL and Redis locally or via Docker
docker compose up postgres redis -d

# Run migrations
alembic upgrade head

# Start API
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd apps/web
pnpm install
pnpm dev
```

### Celery Worker

```bash
cd apps/api
celery -A app.workers.celery_app worker --loglevel=info
```

---

## Project Structure

```
system-design-simulator/
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── app/                # App Router pages
│   │   ├── components/         # React components
│   │   │   ├── editor/         # Architecture editor
│   │   │   ├── simulation/     # Simulation dashboard
│   │   │   ├── cost/           # Cost estimation
│   │   │   ├── layout/         # App shell
│   │   │   └── ui/             # Shared UI primitives
│   │   ├── features/           # Feature-specific logic
│   │   ├── stores/             # Zustand state stores
│   │   ├── hooks/              # React hooks
│   │   ├── lib/                # Utilities, API client
│   │   └── types/              # TypeScript types
│   │
│   └── api/                    # FastAPI backend
│       ├── app/
│       │   ├── api/            # Route handlers
│       │   ├── core/           # Config, security, database
│       │   ├── models/         # SQLAlchemy models
│       │   ├── schemas/        # Pydantic schemas
│       │   ├── services/       # Business logic
│       │   ├── repositories/   # Data access layer
│       │   ├── simulation/     # Simulation engine
│       │   ├── cost/           # Cost estimation engine
│       │   ├── reports/        # PDF report generation
│       │   └── workers/        # Celery tasks
│       ├── migrations/         # Alembic database migrations
│       └── tests/              # Backend tests
│
├── infrastructure/
│   ├── docker/                 # Dockerfiles
│   └── nginx/                  # Nginx configuration
│
├── docs/                       # Documentation
├── docker-compose.yml
├── .env.example
└── .github/workflows/ci.yml
```

---

## API Documentation

FastAPI provides automatic OpenAPI documentation at `/docs` when the API is running.

### Key Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/projects` | List/create projects |
| GET/PUT/DELETE | `/api/projects/{id}` | Project CRUD |
| POST | `/api/projects/{id}/validate` | Validate architecture |
| POST | `/api/simulations` | Start simulation |
| GET | `/api/simulations/{id}` | Simulation status |
| GET | `/api/simulations/{id}/results` | Simulation results |
| POST | `/api/cost/estimate` | Cost estimation |
| GET | `/api/templates` | Architecture templates |
| POST | `/api/import` | Import architecture |
| POST | `/api/export` | Export architecture |
| POST | `/api/reports/generate/{id}` | Generate PDF report |
| GET | `/api/learning` | Learning topics |
| WS | `/ws/simulation/{id}` | Real-time simulation stream |

---

## Simulation Model

The simulation engine uses queueing theory to model distributed system behavior:

- **M/M/c queues** for multi-server systems
- **Erlang-C formula** for calculating wait probabilities
- **Little's Law** for queue depth estimation
- Time-stepped simulation (default Δt = 0.1s)
- Deterministic mode via random seed

See [docs/simulation.md](docs/simulation.md) for detailed documentation.

---

## Environment Variables

See [.env.example](.env.example) for all variables. Critical ones:

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `REDIS_URL` | Redis connection string | Yes |
| `JWT_SECRET` | Secret for JWT tokens | Yes (generate!) |
| `CORS_ORIGINS` | Allowed CORS origins | Yes |
| `CELERY_BROKER_URL` | Celery broker URL | Yes |

---

## Running Tests

```bash
# Backend
cd apps/api && pytest -v

# Frontend
cd apps/web && pnpm test

# E2E (requires running app)
cd apps/web && pnpm test:e2e
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Database connection refused | Ensure PostgreSQL is running: `docker compose up postgres` |
| Redis connection refused | Ensure Redis is running: `docker compose up redis` |
| Migration fails | Check `DATABASE_URL_SYNC` uses `postgresql://` (not `postgresql+asyncpg://`) |
| Frontend can't reach API | Check `NEXT_PUBLIC_API_URL` matches API port |
| Simulation stays "queued" | Ensure Celery worker is running |

---

## License

MIT

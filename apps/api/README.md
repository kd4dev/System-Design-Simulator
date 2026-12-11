# System Design Simulator — Backend API

FastAPI backend for simulating distributed architectures, running queueing-theory predictive analysis, estimating multi-cloud costs, and persisting projects and simulations in MongoDB Atlas.

---

## Architecture Highlights

- **FastAPI (Python 3.12+)** with lifespan management (`@asynccontextmanager`) and `asyncio.to_thread` execution for CPU-bound simulations.
- **MongoDB Atlas** persistence via the official PyMongo Async API (`AsyncMongoClient`) with cascading project-to-simulation cleanup.
- **Clerk Authentication** with strict cryptographic JWT verification (`CLERK_JWT_KEY` / `CLERK_SECRET_KEY`).
- **Queueing Theory Simulation Engine** (overflow-safe Erlang-C M/M/c queues, Little's Law, stateful Token Bucket rate limiting, bounded FIFO queues, harmonic read/write DB pools).
- **NetworkX** graph traversal supporting weighted edge routing and BFS fallback on cyclic topologies.
- **Multi-Cloud Cost Estimator** supporting AWS, GCP, and Azure pricing tables.

---

## Directory Structure

```
apps/api/
├── app/
│   ├── api/                 # FastAPI API Route Handlers
│   │   ├── projects.py      # Project CRUD, validation, simulation triggering
│   │   ├── simulations.py   # Simulation history, cancellation, and results
│   │   ├── templates.py     # System blueprint catalog templates
│   │   ├── cost.py          # AWS, GCP, and Azure cost estimation
│   │   └── import_export.py # Schema-validated JSON & YAML import/export
│   ├── core/                # Config, MongoDB lifespan, auth dependencies & security
│   ├── cost/                # Multi-cloud cost engine and provider pricing tables
│   ├── models/              # User model
│   ├── repositories/        # Shared MongoDB helpers + project/simulation repos
│   ├── schemas/             # Pydantic v2 models & canonical node type helpers
│   ├── services/            # Project, simulation, template, and validation services
│   └── simulation/          # Queueing math, traffic generator, metrics, bottlenecks
│       └── components/      # 25 component simulation profiles
├── tests/                   # Pytest test suite (23 tests)
└── pyproject.toml           # Dependencies & project metadata
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Healthcheck |
| `GET` | `/api/projects` | List projects owned by the authenticated Clerk user |
| `POST` | `/api/projects` | Create a new system design project |
| `GET` | `/api/projects/{id}` | Retrieve project architecture document |
| `PUT` | `/api/projects/{id}` | Update architecture nodes, edges, or settings |
| `DELETE` | `/api/projects/{id}` | Delete project and cascade-delete its simulation history |
| `POST` | `/api/projects/{id}/validate` | Validate topology connectivity, self-loops, and cycles |
| `POST` | `/api/projects/{id}/simulate` | Run simulation, persist history, and return telemetry + cost |
| `POST` | `/api/simulations` | Create and run a named simulation |
| `GET` | `/api/simulations/{id}` | Fetch simulation metadata |
| `GET` | `/api/simulations/{id}/results` | Fetch simulation summary, time series, and bottlenecks |
| `POST` | `/api/simulations/{id}/cancel` | Cancel an active simulation |
| `GET` | `/api/simulations/project/{id}` | List past simulations for a project |
| `GET` | `/api/templates` | Retrieve 6 blueprint templates |
| `GET` | `/api/templates/{id}` | Retrieve a single template by ID |
| `POST` | `/api/templates/{id}/use` | Clone a template into a new user project |
| `POST` | `/api/cost/estimate` | Estimate monthly/yearly cost (`aws`, `gcp`, `azure`) |
| `GET` | `/api/cost/estimates/{id}` | Compute cost estimate for a saved project (`?provider=aws`) |
| `POST` | `/api/import` | Parse and validate JSON or YAML architecture payloads |
| `POST` | `/api/export` | Export project architecture as JSON or YAML |

---

## Environment Configuration

Create `.env` inside `apps/api/` (copy from `.env.example`):

```ini
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=system_design_simulator
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
API_DEBUG=false
```

---

## Local Setup, Tests & Linting

```bash
python3 -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Run tests & linter
.venv/bin/pytest -v
.venv/bin/ruff check app/
```

- API Base URL: **http://localhost:8000**
- Interactive Swagger UI Docs: **http://localhost:8000/docs**

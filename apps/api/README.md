# System Design Simulator — Backend API

FastAPI backend for simulating distributed architectures, running queueing-theory predictive analysis, and persisting user projects and simulations in MongoDB Atlas.

---

## Architecture Highlights

- **FastAPI (Python 3.12+)** with lifespan management (`@asynccontextmanager`) for clean startup/shutdown.
- **MongoDB Atlas** persistence via the official PyMongo Async API (`AsyncMongoClient`).
- **Clerk Authentication** with backend cryptographic JWT verification.
- **Queueing Theory Simulation Engine** (M/M/c queues, Erlang-C waiting probability, Little's Law, Token Bucket rate limiting).
- **NetworkX** directed graph traversal in topological order.
- **AWS On-Demand Cost Estimation** engine.

---

## Directory Structure

```
apps/api/
├── app/
│   ├── api/                 # FastAPI API Route Handlers
│   │   ├── projects.py      # Project CRUD, validation, simulation triggering
│   │   ├── simulations.py   # Simulation history and results endpoints
│   │   ├── templates.py     # System blueprint catalog templates
│   │   ├── cost.py          # AWS cloud pricing estimation
│   │   └── import_export.py # Architecture JSON & PDF report exports
│   ├── core/                # Core configuration, lifespan, and database setup
│   │   ├── config.py        # Pydantic Settings
│   │   ├── database.py      # MongoDB Atlas client & lifespan hook
│   │   ├── deps.py          # Clerk auth dependency injection
│   │   └── security.py      # Clerk JWT verification logic
│   ├── repositories/        # Database access layer
│   │   ├── project.py       # MongoDB projects collection operations
│   │   └── simulation.py    # MongoDB simulations collection operations
│   ├── schemas/             # Pydantic v2 data models
│   ├── services/            # Business logic layer
│   └── simulation/          # Mathematical simulation engine
│       ├── engine.py        # Topological graph runner & time-series loop
│       ├── queueing.py      # M/M/c, Erlang-C, and Little's Law formulas
│       ├── bottleneck.py    # Bottleneck detection heuristics
│       └── components/      # 18 component simulation profiles
├── tests/                   # Pytest test suite
└── pyproject.toml           # Project dependencies & tool configurations
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Healthcheck and MongoDB connection status |
| `GET` | `/api/projects` | List projects owned by the authenticated Clerk user |
| `POST` | `/api/projects` | Create a new system design project |
| `GET` | `/api/projects/{id}` | Retrieve project architecture document |
| `PUT` | `/api/projects/{id}` | Update architecture nodes, edges, or metadata |
| `DELETE` | `/api/projects/{id}` | Delete project |
| `POST` | `/api/projects/{id}/validate` | Validate architecture graph topology & connectivity |
| `POST` | `/api/projects/{id}/simulate` | Run queueing simulation and generate time-series telemetry |
| `GET` | `/api/simulations/{id}` | Fetch simulation run results and bottlenecks |
| `GET` | `/api/templates` | Retrieve blueprint templates catalog |
| `POST` | `/api/cost/estimate` | Compute AWS cloud infrastructure pricing |
| `POST` | `/api/projects/{id}/export` | Export architecture JSON |
| `POST` | `/api/projects/import` | Import architecture JSON into new project |

---

## Environment Configuration

Create `.env` inside `apps/api/` (copy from `.env.example`):

```ini
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=system_design_simulator
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]
API_DEBUG=false
```

---

## Local Setup & Development

```bash
# 1. Create and activate Python virtual environment
python3 -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate

# 2. Install dependencies in editable mode with dev tools
pip install -e ".[dev]"

# 3. Start development server with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API Base URL: **http://localhost:8000**
- Interactive Swagger UI Docs: **http://localhost:8000/docs**
- ReDoc Docs: **http://localhost:8000/redoc**

---

## Running Tests

```bash
# Run full backend test suite
pytest -v

# Run with test coverage report
pytest --cov=app tests/
```

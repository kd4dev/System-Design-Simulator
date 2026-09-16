# Development Guide

## Prerequisites

- Docker & Docker Compose (for database and Redis)
- Node.js 22+ with pnpm
- Python 3.12+

## Initial Setup

```bash
# 1. Clone repository
git clone https://github.com/kd4dev/System-Design-Simulator.git
cd System-Design-Simulator

# 2. Copy environment template
cp .env.example .env
# Edit .env and set a real JWT_SECRET

# 3. Start infrastructure
docker compose up postgres redis -d

# 4. Setup backend
cd apps/api
python -m venv .venv
source .venv/bin/activate  # or .venv/Scripts/activate on Windows
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 5. Setup frontend (new terminal)
cd apps/web
pnpm install
pnpm dev

# 6. Start Celery worker (new terminal)
cd apps/api
source .venv/bin/activate
celery -A app.workers.celery_app worker --loglevel=info
```

## Alternatively: Full Docker Setup

```bash
cp .env.example .env
docker compose up --build
docker compose exec api alembic upgrade head
```

## Development Workflow

### Backend

```bash
cd apps/api

# Run API with hot-reload
uvicorn app.main:app --reload --port 8000

# Run tests
pytest -v

# Lint
ruff check .

# Auto-fix lint issues
ruff check . --fix

# Format
ruff format .
```

### Frontend

```bash
cd apps/web

# Development server
pnpm dev

# Type checking
pnpm typecheck

# Lint
pnpm lint

# Unit tests
pnpm test

# E2E tests (requires running app)
pnpm test:e2e

# Production build
pnpm build
```

### Database

```bash
cd apps/api

# Create migration after model changes
alembic revision --autogenerate -m "description"

# Run migrations
alembic upgrade head

# Rollback
alembic downgrade -1

# View current version
alembic current
```

## Adding a New Component Type

1. **Frontend** — Add entry to `apps/web/features/architecture/component-registry.ts`
2. **Frontend** — Add config form in `apps/web/components/editor/config-forms/`
3. **Backend** — Create simulator in `apps/api/app/simulation/components/`
4. **Backend** — Register in `apps/api/app/simulation/components/factory.py`
5. **Backend** — Add cost mapping in `apps/api/app/cost/providers/aws.py`

## Code Style

- **TypeScript**: Strict mode, no `any` types, Tailwind CSS for styling
- **Python**: Ruff for linting/formatting, Pydantic v2 models, SQLAlchemy 2.0 async
- **Git**: Conventional commits recommended (feat:, fix:, docs:, test:)

## Troubleshooting

### Port conflicts
Default ports: Frontend 3000, API 8000, PostgreSQL 5432, Redis 6379.
Change in `.env` or `docker-compose.yml` if conflicts exist.

### Database connection issues
Ensure PostgreSQL is running and `DATABASE_URL` is correct.
For Docker: `docker compose ps` to check service health.

### Worker not processing jobs
Ensure Celery worker is running and can connect to Redis broker.
Check `CELERY_BROKER_URL` in `.env`.

# Development Guide

## Overview

The System Design Simulator consists of:
- **`apps/web`**: Next.js 15 (App Router), React 19, React Flow (`@xyflow/react`), Recharts, Zustand, Tailwind CSS v4, Clerk Auth.
- **`apps/api`**: FastAPI, Python queueing simulation engine (M/M/c, Erlang-C, stateful Token Bucket), PyMongo Async (`AsyncMongoClient`), Clerk Python SDK.

No Docker, PostgreSQL, Alembic, Celery, or Redis servers are required for local development.

---

## Prerequisites

- Node.js 18+ & npm
- Python 3.12+ (Python 3.12–3.14)
- MongoDB Atlas cluster URI (free M0 tier)
- Clerk account API keys (free tier)

---

## Local Setup

### 1. Clone & Configure
```bash
git clone https://github.com/kd4dev/System-Design-Simulator.git
cd System-Design-Simulator

# Copy environment templates
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

### 2. Backend
```bash
cd apps/api
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend
```bash
cd apps/web
npm install
npm run dev
```

---

## Testing

### Backend Unit & Integration Tests & Linting
```bash
cd apps/api
source .venv/bin/activate
pytest -v
ruff check app/
```

### Frontend Tests, Typecheck, Lint & Build
```bash
cd apps/web
npx vitest run
npm run typecheck
npm run lint
npm run build
```

# Human Setup Guide

Everything you need to run the System Design Simulator locally.

## Prerequisites

- **Docker** (for PostgreSQL)
- **Python 3.12+** (for the backend)
- **Node.js 18+** with npm/pnpm (for the frontend)

## Quick Start

### 1. Environment
```bash
cp .env.example .env
```

### 2. Start PostgreSQL
```bash
docker compose up -d
```

### 3. Backend Setup
```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -e .
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Frontend Setup (new terminal)
```bash
cd apps/web
npm install
npm run dev
```

### 5. Open the Application
Visit [http://localhost:3000](http://localhost:3000)

## That's It!

No Redis, Celery, workers, or other infrastructure required.
The application uses a dev user automatically in debug mode — no registration needed.

## Stopping
```bash
# Stop PostgreSQL
docker compose down

# Stop backend and frontend with Ctrl+C
```

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Database connection error | Make sure `docker compose up -d` ran successfully |
| Port 5432 in use | Stop any local PostgreSQL or change the port in .env |
| Port 3000 in use | Kill the process or use `npm run dev -- -p 3001` |
| Port 8000 in use | Kill the process or change API_PORT in .env |

# System Design Simulator

An interactive educational tool for designing, simulating, and analyzing distributed system architectures.

## What It Does

- **Architecture Editor** — Drag-and-drop system components onto a visual canvas
- **Traffic Simulation** — Run load tests against your architecture to find bottlenecks
- **Performance Analysis** — See throughput, latency, error rates, and per-node metrics
- **Cost Estimation** — Get approximate AWS monthly costs for your architecture
- **Prebuilt Templates** — Start from a working E-Commerce API template

## Architecture

```
         Browser
            │
            ▼
      React / Next.js
            │
        REST API
            │
            ▼
         FastAPI
            │
    ┌───────┴───────┐
    │               │
    ▼               ▼
PostgreSQL    Simulation
 (Docker)      Engine
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS 4, React Flow, Zustand, Recharts |
| Backend | Python 3.12+, FastAPI, SQLAlchemy (async), Pydantic, Alembic |
| Database | PostgreSQL 16 (Docker) |
| Simulation | NetworkX, NumPy, SciPy (queueing theory models) |

## Quick Start

```bash
# 1. Environment
cp .env.example .env

# 2. Start PostgreSQL
docker compose up -d

# 3. Backend
cd apps/api
python -m venv .venv && source .venv/bin/activate
pip install -e .
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# 4. Frontend (new terminal)
cd apps/web
npm install && npm run dev

# 5. Open http://localhost:3000
```

See [docs/HUMAN_SETUP.md](docs/HUMAN_SETUP.md) for detailed setup instructions.

## How Simulation Works

The simulator models each component as a queueing system:

- **M/M/1 and M/M/c queues** for single and multi-instance services
- **Erlang-C formula** for server farm wait-time estimation
- **Cache hit/miss modeling** for Redis/CDN nodes
- **Topological graph traversal** with traffic splitting

Traffic flows through the architecture graph. Each node processes arrivals based on its configured capacity, and forwards output to downstream nodes. The engine collects per-node metrics at each time step and computes summary statistics.

**Note:** This is an educational approximation, not a production-grade distributed systems emulator.

## How Cost Estimation Works

Each component type maps to approximate AWS resource pricing:

| Component | AWS Resource | Example Price |
|-----------|-------------|---------------|
| API Server | EC2 instances | ~$35/instance/month |
| Database | RDS PostgreSQL | ~$175/month |
| Cache | ElastiCache Redis | ~$50/month |
| Load Balancer | ALB | ~$22/month |

Prices are approximate and for educational purposes only.

## Demo Flow

1. Open the application
2. Go to **Templates**
3. Click **Use Template** on "E-Commerce API System"
4. Click **Simulate** in the toolbar
5. Configure traffic (e.g., 5000 req/s, 30s duration)
6. Click **Start Run**
7. View results: metrics, bottlenecks, per-node data, and cost
8. Modify components and re-run to see how results change

## Project Structure

```
project/
├── frontend (apps/web/)
│   ├── app/           # Next.js pages
│   ├── components/    # React components
│   ├── features/      # Feature modules
│   ├── hooks/         # Custom hooks
│   ├── stores/        # Zustand state
│   ├── lib/           # API client, utils
│   └── types/         # TypeScript types
│
├── backend (apps/api/)
│   ├── app/
│   │   ├── api/        # FastAPI routes
│   │   ├── models/     # SQLAlchemy models
│   │   ├── schemas/    # Pydantic schemas
│   │   ├── services/   # Business logic
│   │   ├── simulation/ # Simulation engine
│   │   ├── cost/       # Cost estimation
│   │   └── core/       # Config, DB, auth
│   └── migrations/     # Alembic migrations
│
├── docker-compose.yml  # PostgreSQL only
├── .env.example
└── docs/
```

## License

MIT

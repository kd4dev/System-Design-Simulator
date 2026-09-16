# Architecture

## System Overview

```
                    ┌─────────────────────────────────────┐
                    │         Browser (Client)             │
                    │  Next.js 15 / React 19 / React Flow  │
                    └──────────────┬──────────────────────┘
                                   │
                         HTTP / WebSocket
                                   │
                    ┌──────────────▼──────────────────────┐
                    │         FastAPI Backend              │
                    │   REST API / WebSocket / Auth        │
                    └───┬──────────┬──────────┬───────────┘
                        │          │          │
               ┌────────▼──┐  ┌───▼────┐  ┌──▼──────────┐
               │ PostgreSQL │  │ Redis  │  │   Celery    │
               │   (Data)   │  │(Cache/ │  │  (Workers)  │
               │            │  │ Broker)│  │             │
               └────────────┘  └────────┘  └─────────────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   Simulation Engine   │
                                    │  (NumPy / NetworkX)   │
                                    └───────────────────────┘
```

## Data Flow

### Architecture Editing
1. User drags components onto React Flow canvas
2. React Flow manages node/edge state locally (no API calls during drag)
3. After 2 seconds of inactivity, auto-save triggers
4. Frontend sends PUT `/api/projects/{id}` with updated architecture JSON
5. Backend validates and persists to PostgreSQL JSONB column

### Simulation Execution
1. User configures traffic pattern and clicks "Simulate"
2. Frontend sends POST `/api/simulations` with project_id and config
3. Backend creates simulation record (status: queued), snapshots architecture
4. Backend dispatches Celery task
5. Worker picks up task, runs SimulationEngine
6. Engine publishes progress to Redis pub/sub every 10 time steps
7. WebSocket endpoint subscribes to channel, streams to frontend
8. On completion: results stored in simulation_results table
9. Frontend fetches final results via GET `/api/simulations/{id}/results`

### Cost Estimation
1. Frontend sends POST `/api/cost/estimate` with architecture
2. Backend maps each node to AWS resources using component type and config
3. Returns line-item breakdown with monthly/yearly totals

## Component Architecture

### Frontend
- **App Router** — Next.js 15 with server and client components
- **State** — Zustand for global state (auth, projects, simulations), React Flow for canvas state
- **API Client** — Typed fetch wrapper with auth token injection
- **WebSocket** — Custom hook with auto-reconnect for live simulation

### Backend
- **Routes** → Services → Repositories → Database (layered architecture)
- **Simulation** — Independent engine module, invoked via Celery tasks
- **Cost** — Provider-pattern abstraction (currently AWS)
- **Reports** — ReportLab PDF generation

## Key Design Principles

1. **Architecture as Data** — Single canonical JSON schema used for rendering, persistence, simulation, cost estimation, import/export
2. **Local-first Canvas** — All canvas interactions are instant; persistence is debounced
3. **Background Simulation** — Simulations never block API threads; always via Celery
4. **Separation of Concerns** — UI state, server state, simulation logic, and cost logic are cleanly separated
5. **Extensibility** — New component types only require: registry entry (frontend), simulator class (backend), cost mapping (cost engine)

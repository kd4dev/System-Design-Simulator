# Architecture Documentation

## System Overview

The **System Design Simulator** is a full-stack educational tool designed with a streamlined, modern architecture. It requires no Docker, PostgreSQL, Alembic, Celery, or Redis servers for local development while providing MongoDB Atlas persistence, Clerk authentication, and discrete queueing-theory simulations.

```
                    ┌─────────────────────────────────────────┐
                    │            Browser (Client)             │
                    │   Next.js 15 App Router / React 19      │
                    │   React Flow (@xyflow/react) / Recharts │
                    │   Zustand / Clerk Auth (@clerk/nextjs)  │
                    └────────────────────┬────────────────────┘
                                         │
                               HTTPS / REST (Bearer Token)
                                         │
                    ┌────────────────────▼────────────────────┐
                    │             FastAPI Backend             │
                    │       Clerk JWT Cryptographic Verify    │
                    │       PyMongo Async Client (Lifespan)   │
                    │       Off-thread Engine (asyncio)       │
                    └───────────┬───────────────────┬─────────┘
                                │                   │
                    ┌───────────▼────────┐  ┌───────▼─────────┐
                    │   MongoDB Atlas    │  │Simulation Engine│
                    │   (Cloud NoSQL)    │  │  (M/M/c Queues, │
                    │ - projects         │  │   Token Bucket, │
                    │ - simulations      │  │   NetworkX)     │
                    └────────────────────┘  └─────────────────┘
```

---

## Tech Stack Summary

| Domain | Technology | Purpose |
|---|---|---|
| **Frontend Framework** | Next.js 15 (App Router, React 19) | Server and client rendering, routing, layouts |
| **Canvas & Flow** | React Flow (`@xyflow/react`) | Drag-and-drop 25-component graph, custom `TrafficEdge` heat & RPS overlays |
| **Charts** | Recharts | Time-series throughput/latency/queue charts & multi-cloud cost breakdown |
| **State Management** | Zustand | `editor-store`, `project-store`, `simulation-store`, `theme-store`, `toast-store` |
| **Styling & Theme** | Tailwind CSS v4, Lucide Icons | Linear/Vercel aesthetics, light/dark/system mode with zero-flash script |
| **Authentication** | Clerk (`@clerk/nextjs` + backend verification) | Strict JWT signature verification (`CLERK_JWT_KEY` / `CLERK_SECRET_KEY`), multi-tenant isolation |
| **Backend API** | FastAPI (Python 3.12+) | Async REST endpoints, Pydantic v2 schemas, `asyncio.to_thread` offloaded simulation |
| **Database** | MongoDB Atlas via PyMongo Async (`AsyncMongoClient`) | Native document storage with cascading project-to-simulation cleanup |
| **Simulation Engine** | NetworkX, NumPy, SciPy | Weighted traffic routing, factorial-safe Erlang-C, stateful Token Bucket & bounded queues |
| **Cost Estimator** | Multi-cloud catalog engine | AWS, GCP, and Azure monthly & yearly infrastructure projections |

---

## Data Flow

### 1. Canvas Architecture Editing & Auto-Save
1. The user drags any of the 25 components from the **Component Palette** onto the **React Flow Canvas** (or uses `Cmd/Ctrl+K` Command Palette).
2. Clicking a node opens the **Inspector Panel** (`ConfigPanel`) to edit properties; clicking an edge opens the **Edge Inspector** to configure `trafficPercentage` routing weights.
3. Mutations update `editor-store`, push an undo/redo snapshot, and trigger `useAutoSave` (`PUT /api/projects/{id}`), preserving both graph topology and `settings`.
4. The FastAPI backend verifies the Clerk token, checks project ownership, and updates the MongoDB document.

### 2. Simulation Execution & Interactive Playback
1. The user clicks **Run Simulation** to select a pattern (`constant`, `ramp`, `spike`, `burst`), duration, rate/peak rate, and deterministic `seed`.
2. The frontend sends `POST /api/projects/{id}/simulate` via `SimulationService.run_and_persist_sync`.
3. The backend:
   - Validates topology (entry points, edge references, self-loops, cycles) via `ValidationService`.
   - Runs `SimulationEngine.run()` off the async event loop via `asyncio.to_thread`.
   - Computes per-node telemetry, per-edge flow (`edges` in each snapshot), critical-path end-to-end latency, ingress throughput, bottlenecks, and AWS cost breakdown.
   - Persists the simulation snapshot and results in MongoDB Atlas.
4. The frontend **Simulation Results Panel**:
   - Drives a live playback clock (`00:00.0s`) with Play/Pause, scrubbing, `-5s`/`+5s` stepping, and `1x`–`10x` speeds.
   - Animates utilization colors and metrics on nodes and live RPS badges on `TrafficEdge` connections.
   - Renders **Run Summary**, **Time-Series Charts** (Recharts synced to the clock), **Bottlenecks**, **Per-Component Metrics**, and **Cost Breakdown**.
5. Past runs are accessible anytime via **History** (`SimulationHistoryModal`) for replay or side-by-side comparison.

### 3. Multi-Cloud Cost Estimation
1. Opening **Cost** (`CostModal`) allows switching between **AWS**, **GCP**, and **Azure**.
2. `POST /api/cost/estimate` (and `GET /api/cost/estimates/{project_id}`) resolves canonical component types from both flat and React Flow `data.componentType` schemas and returns itemized pricing plus a Recharts visual distribution.

---

## Authentication & Multi-Tenancy

- **Authentication Provider**: Clerk (`@clerk/nextjs`).
- **Frontend Token Injection**: `apps/web/features/auth/auth-token-sync.tsx` attaches Clerk session Bearer tokens to API requests.
- **Backend Verification**: `app/core/security.py` strictly verifies JWT signatures via `CLERK_JWT_KEY` or `CLERK_SECRET_KEY`. Local unsigned JWT decoding is restricted exclusively to automated `pytest` runs (`PYTEST_CURRENT_TEST`).
- **Data Isolation**: Every query enforces `user_id` ownership, and deleting a project cascades to remove its simulation history (`SimulationRepository.delete_by_project`).

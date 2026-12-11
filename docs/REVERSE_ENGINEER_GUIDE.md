# Master Guide: Reverse Engineering the System Design Simulator

Yeh guide students aur developers ke liye hai jinhe basic React/Python aata hai aur ab **Core CS, Distributed Systems, Backend Architecture, aur System Design** me deep dive karna hai.

---

## Phase 1: Lean Modern Architecture (No Docker Overhead)

Is project ko clean aur lightweight rakha gaya hai — local chalane ke liye Docker, Celery, Redis, ya PostgreSQL server ki zaroorat nahi hai:
- **Frontend**: Next.js 15 (App Router, React 19) + React Flow (`@xyflow/react`) + Recharts + Zustand.
- **Backend**: FastAPI (Python 3.12+) + PyMongo Async (`AsyncMongoClient`).
- **Cloud Database**: MongoDB Atlas (Free M0 Sandbox cluster).
- **Authentication**: Clerk (`@clerk/nextjs` + Cryptographic Backend Token Verification).

### Kaise Reverse Engineer Karein?
1. **`apps/api/app/main.py` padho:** FastAPI ka **Lifespan Context Manager** (`@asynccontextmanager`) dekho—startup pe MongoDB connect hota hai aur indexes create hote hain, shutdown pe connection close hota hai.
2. **`apps/api/pyproject.toml` padho:** Sirf core dependencies rakhi hain (`fastapi`, `pymongo`, `pydantic`, `networkx`, `numpy`, `pyyaml`, `clerk-backend-api`, `pyjwt`)—koi unused bloat nahi.

---

## Phase 2: Authentication & Multi-Tenant Isolation (Clerk)

1. **Frontend (`apps/web/features/auth/auth-token-sync.tsx`):** Clerk ka `getToken()` fetch hoke API client headers me `Authorization: Bearer <token>` attach hota hai.
2. **Backend (`apps/api/app/core/security.py` & `deps.py`):** Token signature `CLERK_JWT_KEY` ya `CLERK_SECRET_KEY` se strictly verify hoti hai (`PYTEST_CURRENT_TEST` sirf offline pytest mocks ke liye isolated hai). Verified `sub` claim se `user_id` derive hota hai.
3. **Multi-Tenancy & Cascade Delete:** Har project aur simulation query `user_id` check karti hai, aur project delete karne par `SimulationRepository.delete_by_project` saari linked simulation history clean karta hai.

---

## Phase 3: Cloud Document Persistence (MongoDB Atlas & PyMongo Async)

1. **`apps/api/app/core/database.py`:** Official `AsyncMongoClient` use hota hai `serverSelectionTimeoutMS=5000` ke saath.
2. **Repository Pattern (`apps/api/app/repositories/base.py`, `project.py`, `simulation.py`):**
   - `to_id_query()` aur `normalize_doc()` BSON `ObjectId` ko JSON-safe `id` string me convert karte hain.
   - `ProjectRepository` aur `SimulationRepository` database queries ko clean layer me isolate karte hain.
3. **Compound Indexes:** `projects` par `{ user_id: 1, updated_at: -1 }` aur `simulations` par `{ project_id: 1, user_id: 1, created_at: -1 }`.

---

## Phase 4: Simulation Engine & Queueing Math

1. **Graph Traversal & Edge Weights (`apps/api/app/simulation/engine.py`):**
   - NetworkX `DiGraph` par topological sort (aur cyclic graphs ke liye BFS fallback) chalta hai.
   - Outgoing edges `config.trafficPercentage` / `weight` support karti hain aur har time-step me `edges` flow snapshot record hota hai.
   - `SimulationEngine.run()` FastAPI me `asyncio.to_thread` ke through off-thread run hota hai taaki event loop block na ho.
2. **Queueing Theory (`apps/api/app/simulation/queueing.py`):**
   - **M/M/c Multi-server Queues & Overflow-Safe Erlang-C:** Factorial overflow avoid karne ke liye iterative Erlang-B recurrence se $C(c, A)$ calculate hota hai.
   - **Little's Law ($L_q = \lambda W_q$)** se queue waiting time aur latency nikalti hai.
3. **Component Simulators (`apps/api/app/simulation/components/`):**
   - **Stateful Token Bucket (`rate_limiter.py`):** Sustained rate ke upar `burstCapacity` reserve se burst spikes absorb hoti hain.
   - **Bounded Queues (`queue_component.py`) & Caches (`cache.py`):** `queueCapacity` exceed hone par overflow drops record hote hain.
   - **Harmonic Read/Write DB Pool (`database.py`):** Read replicas read capacity scale karte hain aur M/M/c `connectionLimit` queue delay model karta hai.
   - **Extra Profiles (`extras.py`):** `CircuitBreakerSimulator`, `ServerlessSimulator` (`lambda`), `SearchClusterSimulator` (`elasticsearch`), `AuthServiceSimulator`, `NotificationServiceSimulator`, aur `DNSSimulator`.
4. **System Metrics (`metrics.py`) & Cost (`cost/providers/`):**
   - `MetricsCollector.summarize()` true system ingress throughput aur critical-path end-to-end latency calculate karta hai.
   - `CatalogCostProvider` (`aws.py`, `gcp.py`, `azure.py`) React Flow aur flat schemas dono ke liye multi-cloud cost estimate karta hai.

---

## Phase 5: Interactive Playback, Charts & History

1. **Time-Series & Cost Charts (`apps/web/components/editor/simulation-results-panel.tsx`):**
   - Digital clock (`00:00.0s`), `-5s`/`+5s` step, `1x`–`10x` playback speed, aur scrubber slider.
   - Recharts `AreaChart`, `LineChart`, aur `BarChart` tabs playback clock ke saath synced hain.
2. **Live Canvas Nodes & Edges (`architecture-node.tsx`, `traffic-edge.tsx`):**
   - Playback ke dauran nodes par utilization/queue/error aur edges par live RPS & heat colors update hote hain.
3. **Simulation History & Comparison (`simulation-history-modal.tsx`):**
   - Purane runs replay kar sakte ho ya kisi bhi 2 runs ka delta side-by-side compare kar sakte ho.

---

## Phase 6: Frontend State, Theme & Tooling

1. **React Flow Canvas (`editor-canvas.tsx` & `component-registry.ts`):** 25 components drag-and-drop ya click-to-add se place hote hain, aur `ConfigPanel` selected node ya edge ki specs edit karta hai.
2. **State Management (`apps/web/stores/` & `hooks/`):**
   - `editor-store.ts`: Nodes, edges, preserved `architectureSettings`, undo/redo stack, live telemetry.
   - `use-auto-save.ts`: 2.0s debounced background autosave (`PUT /api/projects/{id}`).
   - `theme-store.ts` + `globals.css`: System/Light/Dark mode zero-flash initialization ke saath.

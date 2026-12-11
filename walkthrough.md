# Implementation Walkthrough: Modern Architecture & Upgrades

This walkthrough summarizes the active architecture, simulation modeling, UI capabilities, and test coverage of the **System Design Simulator**.

---

## 1. Backend Implementation (FastAPI & MongoDB Atlas)

* **Framework:** FastAPI (Python 3.12+) with Pydantic v2 schemas and `asyncio.to_thread` offloading for CPU-bound simulation runs.
* **Database Persistence (MongoDB Atlas):**
  * Uses the official PyMongo Async driver (`AsyncMongoClient`) with `serverSelectionTimeoutMS=5000` and lifespan index initialization (`init_db` / `close_db`).
  * Shared repository helpers (`app/repositories/base.py`) with `ProjectRepository` and `SimulationRepository`.
  * Compound indexes on `projects` (`{ user_id: 1, updated_at: -1 }`) and `simulations` (`{ project_id: 1, user_id: 1, created_at: -1 }`).
  * Cascading deletion (`delete_by_project`) removes orphaned simulation history when a project is deleted.
* **Authentication & Security (Clerk):**
  * Strict JWT cryptographic verification in `app/core/security.py` via `CLERK_JWT_KEY` or `CLERK_SECRET_KEY` (unverified JWT decoding is strictly restricted to `PYTEST_CURRENT_TEST`).
  * Multi-tenant ownership verification across every project, simulation, cost, and export endpoint.
* **Simulation & Cost Engines:**
  * Overflow-safe Erlang-C M/M/c queueing (`app/simulation/queueing.py`), Little's Law, stateful Token Bucket rate limiters, bounded FIFO queues, harmonic read/write database pools, and 25 component simulator profiles.
  * Weighted edge traffic routing (`trafficPercentage`), per-edge live flow snapshots, cycle detection in `ValidationService`, and true ingress/critical-path aggregation in `MetricsCollector`.
  * Multi-cloud cost estimation across **AWS**, **GCP**, and **Azure** (`app/cost/providers/`).
  * 6 pre-built blueprint templates (`app/services/templates.py`), including a 20-node Real-World Super-App showcase.

---

## 2. Frontend Implementation (Next.js 15, React 19, React Flow, Recharts)

* **Architecture Canvas:**
  * Built with **React Flow v12** (`@xyflow/react`), supporting 25 components across 5 categories plus custom `TrafficEdge` overlays showing live RPS and utilization heat colors.
  * Unified `ConfigPanel` supports editing both component parameters and edge traffic split weights, paired with `editor-store` undo/redo and 2s debounced `useAutoSave`.
* **Interactive Simulation Playback, Charts & History:**
  * Playback strip with digital clock (`00:00.0s`), scrubber, `-5s`/`+5s` stepping, and `1x`–`10x` speed controls.
  * Recharts time-series charts (throughput, queue depth, latency, error rate) and vertical cost distribution bars inside `SimulationResultsPanel` and `CostModal`.
  * `SimulationHistoryModal` lets users replay past MongoDB runs or compare any two runs side-by-side.
* **Templates, Import/Export & Theme:**
  * `/templates` displays miniature SVG topology previews for all 6 blueprints.
  * JSON and YAML import/export with schema validation, shared `import-export.ts` utilities, `Cmd/Ctrl+K` Command Palette, and zero-flash Light/Dark/System theme switching.

---

## 3. Verification

* **Zero Docker Dependency:** Runs natively with `uvicorn app.main:app --reload --port 8000` and `npm run dev`.
* **Automated Tests & Checks:**
  * **Backend:** `pytest -v` (23 tests) and `ruff check app/` (0 errors).
  * **Frontend:** `npx vitest run` (6 files, 15 tests), `npm run typecheck`, `npm run lint`, and `npm run build`.

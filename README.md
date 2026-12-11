# System Design Simulator

An interactive educational tool for designing, simulating, and analyzing distributed system architectures.

## What It Does

- **Architecture Canvas** — Drag-and-drop 25 distributed system components (Microservices, Databases, Caches, Message Queues, Rate Limiters, Circuit Breakers, Object Storage, Lambda, Elasticsearch, Auth Service, DNS, Notification Service, etc.) onto a visual React Flow canvas with configurable weighted traffic split edges
- **Component & Edge Inspector** — Select any node to tune capacity, replicas, latency, and failure rate, or select any connection edge to configure traffic split weights
- **Load Testing Simulation** — Run queueing theory simulations (factorial-free Erlang-C M/M/c queues, Little's Law, stateful Token Bucket rate limiters, and bounded FIFO queues) across constant, ramp, spike, burst, and custom traffic profiles
- **Interactive Playback Clock & Recharts Telemetry** — Scrub through time with a digital clock (`00:00.0s`), step forward/backward (`+5s`/`-5s`), adjust speed (`1x` to `10x`), watch live RPS & heat colors animate across both nodes and edges, and explore time-series throughput/latency/queue charts
- **Simulation History & Run Comparison** — Inspect past runs persisted in MongoDB Atlas, replay them on the canvas, or compare any two runs side-by-side
- **Multi-Cloud Cost Estimation** — Compare approximate monthly & yearly infrastructure bills across **AWS**, **GCP**, and **Azure** with visual cost distribution charts
- **Pre-Built Templates** — 6 industry-standard blueprints (E-Commerce API, High-Read URL Shortener, Event-Driven Order Pipeline, Media Streaming & Search, Serverless Auth & Payment API, and Real-World Super-App Showcase) with miniature SVG topology previews
- **Clerk Authentication & Multi-Tenancy** — Secure project isolation and session token verification
- **Dual Light & Dark Theme** — Clean engineering aesthetics with system-preference support and zero-flash initialization

---

## Architecture Overview

```
              Browser (User)
                    │
                    ▼
          Next.js 15 (React 19)
       [@clerk/nextjs + Recharts + React Flow]
                    │
          REST API (Bearer Token)
                    │
                    ▼
             FastAPI Backend
          [Clerk Token Verify]
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
  MongoDB Atlas          Python Simulation
 (PyMongo Async)             Engine
 - Projects               - M/M/c & Token Bucket
 - Simulations            - NetworkX + Edge Weights
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS 4, React Flow, Recharts, Zustand, Lucide Icons |
| **Authentication** | Clerk (`@clerk/nextjs` on frontend, `clerk-backend-api` on backend) |
| **Backend** | Python 3.12+, FastAPI, PyMongo Async (`AsyncMongoClient`), Pydantic v2 |
| **Database** | MongoDB Atlas (Cloud NoSQL / Document Store) |
| **Simulation** | NetworkX, NumPy (queueing theory & weighted flow models) |
| **Pricing Engine**| Multi-cloud (AWS, GCP, Azure) on-demand resource cost estimator |

---

## Setup & Running Locally (No Docker Required!)

Follow these 6 steps to configure and run the project locally.

### Step 1: Create a MongoDB Atlas Cluster & User
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and sign in or create a free account.
2. Click **Create** to deploy a free **M0 Sandbox** cluster (select your nearest region).
3. Under **Security ➔ Database Access**:
   - Click **Add New Database User**.
   - Choose **Password** authentication.
   - Enter a username and secure password (e.g., `sdsim_user` and your password).
   - Under Built-in Roles, select **Read and write to any database**.
4. Under **Security ➔ Network Access**:
   - Click **Add IP Address**.
   - Choose **Allow Access from Anywhere** (`0.0.0.0/0`) or add your current IP address.

### Step 2: Get Your Atlas Connection String
1. In the Atlas dashboard, click **Connect** on your cluster.
2. Select **Drivers** (Python).
3. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
4. Replace `<username>` and `<password>` with your database user credentials.

### Step 3: Create & Configure Your Clerk Application
1. Go to [dashboard.clerk.com](https://dashboard.clerk.com) and sign in.
2. Click **Create Application** (e.g. name it "System Design Simulator").
3. In the Clerk dashboard, navigate to **API Keys**:
   - Copy the **Publishable Key** (`pk_test_...`).
   - Copy the **Secret Key** (`sk_test_...`).

### Step 4: Copy & Configure Environment Files
```bash
# 1. Backend environment
cp apps/api/.env.example apps/api/.env

# 2. Frontend environment
cp apps/web/.env.example apps/web/.env.local
```

Fill in your actual keys:

* **In `apps/api/.env`**:
  ```ini
  MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
  MONGODB_DB_NAME=system_design_simulator
  CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
  CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
  CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
  ```

* **In `apps/web/.env.local`**:
  ```ini
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_publishable_key
  CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
  NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
  NEXT_PUBLIC_CLERK_SIGN_UP_URL=/register
  NEXT_PUBLIC_API_URL=http://localhost:8000
  ```

### Step 5: Install Dependencies & Start the App

#### Terminal 1 — Backend (FastAPI):
```bash
cd apps/api
python3 -m venv .venv
source .venv/bin/activate       # On Windows: .venv\Scripts\activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```
Backend will be live at **http://localhost:8000** (Interactive API docs at `http://localhost:8000/docs`).

#### Terminal 2 — Frontend (Next.js):
```bash
cd apps/web
npm install
npm run dev
```
Frontend will be live at **http://localhost:3000**.

### Step 6: Verify Authentication, Persistence, and Simulations
1. Open **[http://localhost:3000](http://localhost:3000)** in your browser.
2. Sign up or log in via Clerk.
3. Go to **Projects ➔ New Project** or browse **Templates** and click **Use Template**.
4. Click on any component (or edge) to tune parameters in the inspector sidebar and hit **Save Specs**.
5. Click **Run Simulation** in the top toolbar, choose a traffic profile (`constant`, `ramp`, `spike`, `burst`), and click **Start Run**.
6. Watch live node & edge telemetry animate, inspect **Time-Series Charts**, **Bottlenecks**, **Per-Component Metrics**, **Multi-Cloud Cost Breakdown**, and compare historical runs via **History**.

---

## Component Palette & Configuration (25 Components)

| Component | Key Tunable Parameters | Simulation Model |
|---|---|---|
| **Client** | Requests per second, Traffic Pattern (`constant`/`ramp`/`spike`/`burst`), Duration | Traffic Generator |
| **DNS Resolver** | Lookup latency (ms), Capacity, Failure rate | Global Resolver Cache |
| **API Gateway** | Rate limit (req/s), Base latency, Timeout, Auth/Logging overhead | Throttled Ingress Proxy |
| **Load Balancer** | Algorithm (Round-Robin, Least-Connections, IP Hash), Max connections | Flow Distributor |
| **Reverse Proxy** | Max connections, Base latency | TLS Termination Proxy |
| **CDN** | Cache hit rate, Edge PoP locations, Hit latency | Global Edge Caching |
| **Server / Microservice / Worker / Container** | Capacity per replica (req/s), Instances, Processing latency (ms), Failure rate | M/M/c Multi-server Queue |
| **Lambda / Serverless** | Concurrency limit, Memory (MB), Execution latency, Cold-start penalty | Serverless Auto-Scaling |
| **Auth Service** | Token verification capacity, JWKS cache hit rate, Latency | Identity Provider Queue |
| **Database (PostgreSQL / MySQL / MongoDB)** | Read capacity, Write capacity, Query latency, Connection limit, Read replicas | Harmonic Read/Write M/M/c Pool |
| **Object Storage (S3 / Blob)** | Read IOPS, Write IOPS, Transfer latency, Failure rate | High-throughput Blob Store |
| **Elasticsearch** | Index shards, Per-shard query throughput, Query latency | M/M/c Search Cluster |
| **Cache (Redis / Generic Cache)** | Hit rate, Read capacity, Write capacity, Latency, Memory | Bounded Hit/Miss Cache |
| **Rate Limiter** | Rate limit (req/s), Burst capacity, Latency | Stateful Token Bucket |
| **Circuit Breaker** | Max throughput, Failure threshold, Recovery timeout | Closed/Open/Half-Open Switch |
| **Kafka / Message Queue** | Consumer throughput (msg/s), Queue capacity, Processing latency | Bounded FIFO Buffer Queue |
| **Notification Service** | Delivery throughput, Provider latency, Buffer limit | Async Dispatch Buffer |
| **External API** | Quota capacity (req/s), Latency (ms), Error rate, Timeout | Rate-constrained Dependency |

---

## Running Automated Tests & Linting

### Backend (pytest & ruff)
```bash
cd apps/api
.venv/bin/pytest -v
.venv/bin/ruff check app/
```

### Frontend (vitest, typecheck, lint & build)
```bash
cd apps/web
npx vitest run
npm run typecheck
npm run lint
npm run build
```

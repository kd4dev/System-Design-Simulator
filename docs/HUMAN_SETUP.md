# Human Setup Guide

Quickstart instructions for running the System Design Simulator locally without Docker.

## Prerequisites

- **Node.js 18+** with npm
- **Python 3.12+** (Python 3.12, 3.13, 3.14 supported)
- Free **MongoDB Atlas** account (M0 Sandbox cluster)
- Free **Clerk** account

---

## 1. Environment Setup

### Frontend (`apps/web/.env.local`)
Copy the web environment template:
```bash
cp apps/web/.env.example apps/web/.env.local
```
Fill in your Clerk keys from your Clerk dashboard:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/register
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Backend (`apps/api/.env`)
Copy the backend environment template:
```bash
cp apps/api/.env.example apps/api/.env
```
Fill in your MongoDB connection string and Clerk credentials:
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB_NAME=system_design_simulator
CLERK_SECRET_KEY=sk_test_...
CLERK_PUBLISHABLE_KEY=pk_test_...
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
API_DEBUG=false
```

---

## 2. Start the Backend

```bash
cd apps/api
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The FastAPI backend will start on `http://localhost:8000`. On boot, it connects to MongoDB Atlas and ensures required indexes exist.

---

## 3. Start the Frontend

Open a new terminal:
```bash
cd apps/web
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification

1. Sign up or log in using Clerk.
2. Go to **Projects** to create a project, or open **Templates** to clone one of the 5 pre-built architectures.
3. Drag or click any of the 25 components onto the canvas (Clients, DNS, API Gateway, Load Balancers, Services, Lambda, Auth Service, Caches, Databases, Elasticsearch, Kafka, Queues, Rate Limiters, Circuit Breakers, Object Storage, Notification Service, External APIs).
4. Select any node (or its pencil icon) to configure its capacity, replicas, or latency in the right inspector panel, or select any connection edge to set its traffic split percentage.
5. Click **Run Simulation**, choose a traffic pattern (`constant`, `ramp`, `spike`, or `burst`), and inspect live node/edge telemetry, Recharts time-series graphs, bottlenecks, multi-cloud cost breakdown (**AWS / GCP / Azure**), and past runs via **History**.

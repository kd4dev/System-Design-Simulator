# Human Setup Guide

Quickstart instructions for running the System Design Simulator locally without Docker.

## Prerequisites

- **Node.js 18+** with npm or pnpm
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
Fill in your Clerk publishable key from your Clerk dashboard:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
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
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]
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

The FastAPI backend will start on `http://localhost:8000`. On boot, it automatically initializes MongoDB Atlas collections and creates necessary database indexes.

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

1. Click **Sign up** or **Log in** in the top navigation bar.
2. Go to **Projects** and create a new project.
3. Drag components onto the canvas (Clients, Load Balancers, Services, Caches, Databases, Queues, Rate Limiters, Object Storage, External APIs).
4. Click the pencil icon on any component to adjust its configuration in the right inspector panel.
5. Click **Simulate** to run a system simulation and inspect bottlenecks, throughput, and latency.

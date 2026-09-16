# Human Setup Guide

This document lists **only the steps that require human action** — things the agent cannot do because they need credentials, external accounts, or manual decisions.

---

## 1. Environment Secrets

### JWT Secret (Required)

Generate a cryptographically secure random string for JWT token signing:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(64))"
```

Set it in your `.env` file:

```
JWT_SECRET=<your-generated-secret>
```

> **Never use the default value in production.**

### Database URL (Pre-configured for Docker)

If using Docker Compose (recommended for local development), the database is automatically provisioned. No action needed.

If using an external PostgreSQL instance:

1. Create a PostgreSQL database
2. Set the connection string in `.env`:
   ```
   DATABASE_URL=postgresql+asyncpg://user:password@host:5432/dbname
   DATABASE_URL_SYNC=postgresql://user:password@host:5432/dbname
   ```
3. Run migrations: `alembic upgrade head`
4. Verify: `psql $DATABASE_URL_SYNC -c "SELECT 1"`

### Redis URL (Pre-configured for Docker)

If using Docker Compose, Redis is automatically provisioned. No action needed.

If using an external Redis instance:

```
REDIS_URL=redis://host:6379/0
CELERY_BROKER_URL=redis://host:6379/1
CELERY_RESULT_BACKEND=redis://host:6379/2
```

---

## 2. Cloud Cost Estimation (Optional)

The cost estimator works out of the box with **static approximate pricing** for AWS. No credentials needed for this mode.

To enable **live AWS pricing** (not yet implemented in the current version):

1. Create an AWS IAM user with `AWSPriceListServiceFullAccess` permission
2. Generate access keys
3. Set in `.env`:
   ```
   AWS_ACCESS_KEY_ID=<your-key-id>
   AWS_SECRET_ACCESS_KEY=<your-secret-key>
   AWS_REGION=us-east-1
   ```

---

## 3. Production Deployment

### Domain & SSL

1. Obtain a domain name
2. Configure DNS to point to your server
3. Obtain SSL certificates (e.g., Let's Encrypt)
4. Update `infrastructure/nginx/nginx.conf` with SSL configuration

### Environment Variables for Production

```bash
# Required changes from development defaults:
API_DEBUG=false
JWT_SECRET=<strong-random-secret>
CORS_ORIGINS=https://yourdomain.com
DATABASE_URL=postgresql+asyncpg://user:pass@production-host:5432/sdsim
REDIS_URL=redis://production-redis:6379/0
```

### Container Registry

Push Docker images to your preferred registry (Docker Hub, ECR, GCR):

```bash
docker build -f infrastructure/docker/api.Dockerfile -t your-registry/sds-api:latest .
docker push your-registry/sds-api:latest
```

---

## 4. Verification Checklist

After setup, verify each component:

| Component | Verification Command | Expected Result |
|-----------|---------------------|-----------------|
| PostgreSQL | `docker compose exec postgres pg_isready` | "accepting connections" |
| Redis | `docker compose exec redis redis-cli ping` | "PONG" |
| API | `curl http://localhost:8000/health` | `{"status":"ok"}` |
| Frontend | Open `http://localhost:3000` | Landing page loads |
| Migrations | `docker compose exec api alembic current` | Shows `001` |
| Worker | Check Docker logs | "celery@... ready" |
| Registration | POST to `/api/auth/register` | User created |
| API Docs | Open `http://localhost:8000/docs` | Swagger UI |

---

## Summary of Required Environment Variables

| Variable | Required | Default (Docker) | Human Action |
|----------|----------|-------------------|-------------|
| `JWT_SECRET` | **Yes** | Insecure default | **Generate a real secret** |
| `DATABASE_URL` | Yes | Auto (Docker) | None for Docker |
| `REDIS_URL` | Yes | Auto (Docker) | None for Docker |
| `CORS_ORIGINS` | Yes | `localhost:3000` | Update for production domain |
| `AWS_*` | No | Not set | Only for live AWS pricing |

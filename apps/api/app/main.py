from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.cost import router as cost_router
from app.api.import_export import router as import_export_router
from app.api.projects import router as projects_router
from app.api.simulations import router as simulations_router
from app.api.templates import router as templates_router
from app.core.config import get_settings
from app.core.database import close_db, init_db
from app.core.exceptions import AppException, app_exception_handler


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to MongoDB and ensure indexes
    await init_db()
    yield
    # Shutdown: close MongoDB client
    await close_db()


settings = get_settings()

app = FastAPI(
    title="System Design Simulator API",
    version="0.1.0",
    debug=settings.API_DEBUG,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(AppException, app_exception_handler)

# Include active routers
app.include_router(projects_router)
app.include_router(simulations_router)
app.include_router(templates_router)
app.include_router(import_export_router)
app.include_router(cost_router)


@app.get("/health")
async def health_check():
    return {"status": "ok"}

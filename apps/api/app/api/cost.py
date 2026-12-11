from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.deps import get_current_user
from app.cost.engine import CostEngine
from app.models.user import User
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateRequest, CostEstimateResponse
from app.services.project import ProjectService

router = APIRouter(prefix="/api/cost", tags=["cost"])

CurrentUser = Annotated[User, Depends(get_current_user)]
DbDep = Annotated[AsyncDatabase, Depends(get_db)]


@router.post("/estimate", response_model=CostEstimateResponse)
async def get_cost_estimate(req: CostEstimateRequest, user: CurrentUser):
    engine = CostEngine()
    return engine.estimate(req.architecture, req.provider)


@router.get("/estimates/{project_id}", response_model=list[CostEstimateResponse])
async def get_project_estimates(
    project_id: str,
    user: CurrentUser,
    db: DbDep,
    provider: Annotated[str, Query()] = "aws",
):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    arch = project.get("architecture", {})
    arch_def = ArchitectureDefinition(**arch)
    engine = CostEngine()
    return [engine.estimate(arch_def, provider)]

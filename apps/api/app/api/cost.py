import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.cost.engine import CostEngine
from app.models.user import User
from app.schemas.cost import CostEstimateRequest, CostEstimateResponse
from app.services.project import ProjectService

router = APIRouter(prefix="/api/cost", tags=["cost"])

@router.post("/estimate", response_model=CostEstimateResponse)
async def get_cost_estimate(req: CostEstimateRequest, user: User = Depends(get_current_user)):
    engine = CostEngine()
    return engine.estimate(req.architecture, req.provider)

@router.get("/estimates/{project_id}")
async def get_project_estimates(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    # Mock return for DB estimates
    return []

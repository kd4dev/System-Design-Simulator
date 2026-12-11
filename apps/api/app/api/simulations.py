from typing import Annotated

from fastapi import APIRouter, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.repositories.simulation import SimulationRepository
from app.schemas.simulation import (
    SimulationCreate,
    SimulationResponse,
    SimulationResultResponse,
)
from app.services.simulation import SimulationService

router = APIRouter(prefix="/api/simulations", tags=["simulations"])

CurrentUser = Annotated[User, Depends(get_current_user)]
DbDep = Annotated[AsyncDatabase, Depends(get_db)]


@router.post("", response_model=SimulationResponse, status_code=status.HTTP_201_CREATED)
async def create_simulation(req: SimulationCreate, user: CurrentUser, db: DbDep):
    svc = SimulationService(db)
    return await svc.create_simulation(user, req)


@router.get("/{sim_id}", response_model=SimulationResponse)
async def get_simulation(sim_id: str, user: CurrentUser, db: DbDep):
    svc = SimulationService(db)
    return await svc.get_simulation(user, sim_id)


@router.post("/{sim_id}/cancel", response_model=SimulationResponse)
async def cancel_simulation(sim_id: str, user: CurrentUser, db: DbDep):
    svc = SimulationService(db)
    return await svc.cancel_simulation(user, sim_id)


@router.get("/{sim_id}/results", response_model=SimulationResultResponse)
async def get_simulation_results(sim_id: str, user: CurrentUser, db: DbDep):
    svc = SimulationService(db)
    return await svc.get_results(user, sim_id)


@router.get("/project/{project_id}", response_model=list[SimulationResponse])
async def get_project_simulations(project_id: str, user: CurrentUser, db: DbDep):
    proj_repo = ProjectRepository(db)
    project = await proj_repo.get_by_id(project_id)
    if not project:
        raise NotFoundException("Project not found")
    if project.get("user_id") != user.id:
        raise ForbiddenException("Not authorized to access simulations for this project")

    repo = SimulationRepository(db)
    return await repo.get_all_by_project(project_id, user_id=user.id)

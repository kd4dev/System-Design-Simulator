from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, status
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.deps import get_current_user
from app.cost.engine import CostEngine
from app.models.user import User
from app.schemas.architecture import ArchitectureDefinition, ValidationResult
from app.schemas.project import (
    ProjectCreate,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdate,
)
from app.services.project import ProjectService
from app.services.simulation import SimulationService
from app.services.validation import ValidationService

router = APIRouter(prefix="/api/projects", tags=["projects"])

CurrentUser = Annotated[User, Depends(get_current_user)]
DbDep = Annotated[AsyncDatabase, Depends(get_db)]


@router.get("", response_model=list[ProjectListResponse])
async def list_projects(user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    return await svc.list_projects(user)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(req: ProjectCreate, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    return await svc.create_project(user, req)


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: str, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    return await svc.get_project(user, project_id)


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: str, req: ProjectUpdate, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    return await svc.update_project(user, project_id, req)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: str, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    await svc.delete_project(user, project_id)


@router.post("/{project_id}/validate", response_model=ValidationResult)
async def validate_architecture(project_id: str, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    val_svc = ValidationService()
    return val_svc.validate_architecture(project.get("architecture", {}))


@router.post("/{project_id}/simulate")
async def run_simulation(
    project_id: str,
    user: CurrentUser,
    db: DbDep,
    config: Annotated[dict[str, Any] | None, Body()] = None,
):
    """Run simulation off the event loop, persist history, and return results + cost estimate."""
    proj_svc = ProjectService(db)
    project = await proj_svc.get_project(user, project_id)

    sim_svc = SimulationService(db)
    sim_results, merged_arch = await sim_svc.run_and_persist_sync(user, project, config or {})

    cost_engine = CostEngine()
    arch_def = ArchitectureDefinition(**merged_arch)
    cost_data = cost_engine.estimate(arch_def, "aws")

    return {
        "simulation": sim_results,
        "cost": cost_data.model_dump(),
    }

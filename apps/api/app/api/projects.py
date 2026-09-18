import uuid

from fastapi import APIRouter, Depends, status, Body, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.simulation.engine import SimulationEngine
from app.schemas.architecture import ArchitectureDefinition
from app.cost.engine import CostEngine

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.architecture import ValidationResult
from app.schemas.project import (
    ProjectCreate,
    ProjectListResponse,
    ProjectResponse,
    ProjectUpdate,
)
from app.services.project import ProjectService
from app.services.validation import ValidationService

router = APIRouter(prefix="/api/projects", tags=["projects"])

@router.get("", response_model=list[ProjectListResponse])
async def list_projects(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.list_projects(user)

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(req: ProjectCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.create_project(user, req)

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.get_project(user, project_id)

@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: uuid.UUID, req: ProjectUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.update_project(user, project_id, req)

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    await svc.delete_project(user, project_id)

@router.post("/{project_id}/validate", response_model=ValidationResult)
async def validate_architecture(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    val_svc = ValidationService()
    return val_svc.validate_architecture(project.architecture)

@router.post("/{project_id}/simulate")
async def run_simulation(
    project_id: uuid.UUID,
    config: dict = Body(default={}),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Run simulation synchronously and return results + cost estimate."""
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    
    # Validate architecture
    val_svc = ValidationService()
    validation = val_svc.validate_architecture(project.architecture)
    if not validation.valid:
        error_msg = "; ".join([e.message for e in validation.errors])
        raise HTTPException(status_code=400, detail=f"Architecture is invalid: {error_msg}")
    
    # Merge simulation config into architecture
    architecture = dict(project.architecture) if project.architecture else {}
    if 'settings' not in architecture:
        architecture['settings'] = {}
    settings = architecture.get('settings', {})
    if isinstance(settings, str):
        settings = {}
    settings['trafficPattern'] = {
        'type': config.get('trafficPattern', 'constant'),
        'rate': config.get('rate', 1000),
    }
    settings['duration'] = config.get('duration', 60)
    settings['seed'] = config.get('seed', 42)
    architecture['settings'] = settings
    
    # Run simulation
    engine = SimulationEngine(architecture)
    sim_results = engine.run()
    
    # Run cost estimation
    cost_engine = CostEngine()
    arch_def = ArchitectureDefinition(**architecture)
    cost_data = cost_engine.estimate(arch_def, 'aws')
    
    return {
        'simulation': sim_results,
        'cost': cost_data.model_dump(),
    }

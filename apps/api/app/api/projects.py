import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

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

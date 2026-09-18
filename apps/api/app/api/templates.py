import uuid

from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.template import TemplateResponse
from app.schemas.project import ProjectResponse
from app.services.templates import TemplateService
from app.services.project import ProjectService

router = APIRouter(prefix="/api/templates", tags=["templates"])
svc = TemplateService()

@router.get("", response_model=list[TemplateResponse])
async def get_templates():
    return svc.get_all()

@router.get("/{tmpl_id}", response_model=TemplateResponse)
async def get_template(tmpl_id: str):
    tmpl = svc.get_by_id(tmpl_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    return tmpl

@router.post("/{tmpl_id}/use", response_model=ProjectResponse)
async def use_template(
    tmpl_id: str,
    body: dict = Body(default={}),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new project from a template."""
    tmpl = svc.get_by_id(tmpl_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    
    from app.models.project import Project
    project = Project(
        user_id=user.id,
        name=body.get('name', tmpl.name),
        description=body.get('description', tmpl.description),
        architecture=tmpl.architecture,
    )
    proj_svc = ProjectService(db)
    return await proj_svc.repo.create(project)

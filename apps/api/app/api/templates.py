from typing import Annotated, Any

from fastapi import APIRouter, Body, Depends, HTTPException
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.schemas.project import ProjectResponse
from app.schemas.template import TemplateResponse
from app.services.templates import TemplateService

router = APIRouter(prefix="/api/templates", tags=["templates"])
svc = TemplateService()

CurrentUser = Annotated[User, Depends(get_current_user)]
DbDep = Annotated[AsyncDatabase, Depends(get_db)]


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
    user: CurrentUser,
    db: DbDep,
    body: Annotated[dict[str, Any] | None, Body()] = None,
):
    """Create a new project from a template for the authenticated user."""
    tmpl = svc.get_by_id(tmpl_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")

    payload = body or {}
    proj_repo = ProjectRepository(db)
    doc = {
        "user_id": user.id,
        "name": payload.get("name", tmpl.name),
        "description": payload.get("description", tmpl.description),
        "architecture": tmpl.architecture,
        "settings": {},
    }
    return await proj_repo.create(doc)

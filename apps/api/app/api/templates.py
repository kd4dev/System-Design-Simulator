
from fastapi import APIRouter, HTTPException

from app.schemas.template import TemplateResponse
from app.services.templates import TemplateService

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

import json

import yaml
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.import_export import ExportRequest, ExportResponse, ImportRequest
from app.services.project import ProjectService

router = APIRouter(prefix="/api", tags=["import_export"])

@router.post("/import")
async def import_architecture(req: ImportRequest, user: User = Depends(get_current_user)):
    data = req.data
    if req.format == "yaml" and isinstance(data, str):
        data = yaml.safe_load(data)
    elif req.format == "json" and isinstance(data, str):
        data = json.loads(data)
    return {"message": "Import parsed successfully", "architecture": data}

@router.post("/export", response_model=ExportResponse)
async def export_architecture(req: ExportRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, req.project_id)
    
    data = project.architecture
    if req.format == "yaml":
        data = yaml.dump(data)
    elif req.format == "json":
        data = json.dumps(data, indent=2)
        
    return ExportResponse(
        data=data,
        format=req.format,
        filename=f"{project.name.replace(' ', '_')}.{req.format}"
    )

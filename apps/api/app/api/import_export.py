import json
from typing import Annotated

import yaml
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import ValidationError as PydanticValidationError
from pymongo.asynchronous.database import AsyncDatabase

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.import_export import ExportRequest, ExportResponse, ImportRequest
from app.services.project import ProjectService

router = APIRouter(prefix="/api", tags=["import_export"])

CurrentUser = Annotated[User, Depends(get_current_user)]
DbDep = Annotated[AsyncDatabase, Depends(get_db)]


@router.post("/import")
async def import_architecture(req: ImportRequest, user: CurrentUser):
    data = req.data
    try:
        if req.format == "yaml" and isinstance(data, str):
            data = yaml.safe_load(data)
        elif req.format == "json" and isinstance(data, str):
            data = json.loads(data)
    except (yaml.YAMLError, json.JSONDecodeError) as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Malformed {req.format.upper()} architecture payload: {e!s}",
        ) from e

    if not isinstance(data, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Imported architecture must be a JSON/YAML object",
        )

    try:
        validated = ArchitectureDefinition(**data)
    except PydanticValidationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid architecture schema: {e.errors()[0]['msg'] if e.errors() else str(e)}",
        ) from e

    return {"message": "Import parsed successfully", "architecture": validated.model_dump()}


@router.post("/export", response_model=ExportResponse)
async def export_architecture(req: ExportRequest, user: CurrentUser, db: DbDep):
    svc = ProjectService(db)
    project = await svc.get_project(user, req.project_id)

    data = project.get("architecture", {})
    if req.format == "yaml":
        formatted_data = yaml.safe_dump(data, sort_keys=False)
    else:
        formatted_data = json.dumps(data, indent=2)

    project_name = project.get("name", "architecture").replace(" ", "_")
    return ExportResponse(
        data=formatted_data,
        format=req.format,
        filename=f"{project_name}.{req.format}",
    )

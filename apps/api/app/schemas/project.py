import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ProjectCreate(BaseModel):
    name: str
    description: str | None = None
    architecture: dict[str, Any] = {}

class ProjectUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    architecture: dict[str, Any] | None = None
    settings: dict[str, Any] | None = None

class ProjectResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None = None
    architecture: dict[str, Any]
    settings: dict[str, Any]
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ProjectListResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None = None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

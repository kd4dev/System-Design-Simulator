import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class TemplateResponse(BaseModel):
    id: str | uuid.UUID
    name: str
    description: str
    category: str
    architecture: dict[str, Any]
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

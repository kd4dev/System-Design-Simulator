import uuid
from typing import Any, Literal

from pydantic import BaseModel


class ImportRequest(BaseModel):
    format: Literal["json", "yaml"]
    data: str | dict[str, Any]

class ExportRequest(BaseModel):
    project_id: uuid.UUID
    format: Literal["json", "yaml"]

class ExportResponse(BaseModel):
    data: str | dict[str, Any]
    format: str
    filename: str

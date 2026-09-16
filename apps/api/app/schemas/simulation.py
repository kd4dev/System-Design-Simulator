import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict

from app.models.simulation import SimulationStatus


class SimulationCreate(BaseModel):
    project_id: uuid.UUID
    name: str
    config: dict[str, Any] = {}

class SimulationResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    status: SimulationStatus
    config: dict[str, Any]
    created_at: datetime
    started_at: datetime | None = None
    completed_at: datetime | None = None
    model_config = ConfigDict(from_attributes=True)

class BottleneckInfo(BaseModel):
    node_id: str
    node_label: str
    severity: str
    reason: str
    impact: str
    mitigation: str

class SimulationResultResponse(BaseModel):
    id: uuid.UUID
    simulation_id: uuid.UUID
    summary_metrics: dict[str, Any]
    time_series: list[dict[str, Any]]
    node_metrics: dict[str, Any]
    bottlenecks: list[BottleneckInfo]
    model_config = ConfigDict(from_attributes=True)

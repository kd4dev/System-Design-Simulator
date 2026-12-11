from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, ConfigDict


class SimulationStatus(str, Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"


class SimulationCreate(BaseModel):
    project_id: str
    name: str
    config: dict[str, Any] = {}


class SimulationResponse(BaseModel):
    id: str
    project_id: str
    name: str
    status: SimulationStatus
    config: dict[str, Any] = {}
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
    id: str
    simulation_id: str
    summary_metrics: dict[str, Any] = {}
    time_series: list[dict[str, Any]] = []
    node_metrics: dict[str, Any] = {}
    bottlenecks: list[BottleneckInfo] = []
    model_config = ConfigDict(from_attributes=True)

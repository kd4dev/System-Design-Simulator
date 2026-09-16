from typing import Any, Literal

from pydantic import BaseModel, model_validator


class NodePosition(BaseModel):
    x: float
    y: float

class ArchitectureNode(BaseModel):
    id: str
    type: str
    label: str
    position: NodePosition
    config: dict[str, Any] = {}
    data: dict[str, Any] = {}

class ArchitectureEdge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: str | None = None
    targetHandle: str | None = None
    config: dict[str, Any] = {}

class TrafficSegment(BaseModel):
    startTime: float
    endTime: float
    rate: float

class TrafficPattern(BaseModel):
    type: Literal["constant", "ramp", "burst", "spike", "custom", "steady"] = "constant"
    segments: list[TrafficSegment] | None = None
    rate: float | None = 1000
    start_rate: float | None = None
    end_rate: float | None = None
    base_rate: float | None = None
    burst_rate: float | None = None
    burst_duration: float | None = None
    burst_interval: float | None = None
    spike_rate: float | None = None
    spike_at: float | None = None

    @model_validator(mode="before")
    @classmethod
    def normalize_pattern(cls, data: Any) -> Any:
        if isinstance(data, str):
            return {"type": "constant" if data == "steady" else data, "rate": 1000}
        if isinstance(data, dict) and data.get("type") == "steady":
            data["type"] = "constant"
        return data

class SimulationSettings(BaseModel):
    trafficPattern: TrafficPattern = TrafficPattern(type="constant", rate=1000)
    duration: float = 60.0
    seed: int | None = 42
    timeStep: float = 0.1

    @model_validator(mode="before")
    @classmethod
    def normalize_settings(cls, data: Any) -> Any:
        if isinstance(data, dict):
            tp = data.get("trafficPattern")
            if isinstance(tp, str):
                rate = data.get("requestsPerSecond", data.get("rate", 1000))
                data["trafficPattern"] = {"type": "constant", "rate": rate}
            elif isinstance(tp, dict) and tp.get("type") == "steady":
                tp["type"] = "constant"
        return data

class ArchitectureDefinition(BaseModel):
    schemaVersion: str = "1.0"
    nodes: list[ArchitectureNode] = []
    edges: list[ArchitectureEdge] = []
    settings: SimulationSettings = SimulationSettings(trafficPattern=TrafficPattern(type="constant", rate=1000), duration=60.0)
    metadata: dict[str, Any] = {}

    @model_validator(mode="before")
    @classmethod
    def ensure_settings(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "settings" not in data or data["settings"] is None:
                data["settings"] = {
                    "trafficPattern": {"type": "constant", "rate": 1000},
                    "duration": 60.0
                }
            if "nodes" not in data:
                data["nodes"] = []
            if "edges" not in data:
                data["edges"] = []
        return data

class ValidationError(BaseModel):
    nodeId: str | None = None
    edgeId: str | None = None
    severity: Literal["error", "warning"]
    message: str
    suggestion: str | None = None

class ValidationResult(BaseModel):
    valid: bool
    errors: list[ValidationError]
    warnings: list[ValidationError]

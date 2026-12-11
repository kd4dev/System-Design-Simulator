from typing import Any, Literal

from pydantic import BaseModel, model_validator


def extract_node_type(node: Any) -> str:
    """Resolve canonical component type from either React Flow or flat node schemas."""
    if isinstance(node, dict):
        data = node.get("data")
        if isinstance(data, dict) and data.get("componentType"):
            return str(data["componentType"]).lower().strip()
        if node.get("componentType"):
            return str(node["componentType"]).lower().strip()
        node_type = str(node.get("type") or "").lower().strip()
    else:
        data = getattr(node, "data", None)
        if isinstance(data, dict) and data.get("componentType"):
            return str(data["componentType"]).lower().strip()
        comp_type = getattr(node, "componentType", None)
        if comp_type:
            return str(comp_type).lower().strip()
        node_type = str(getattr(node, "type", "") or "").lower().strip()

    if node_type not in ("", "architecturenode", "custom", "default"):
        return node_type
    return "service"


def extract_node_label(node: Any) -> str:
    """Resolve human-readable label from either React Flow or flat node schemas."""
    if isinstance(node, dict):
        data = node.get("data")
        if isinstance(data, dict) and data.get("label"):
            return str(data["label"])
        return str(node.get("label") or node.get("id") or "")
    data = getattr(node, "data", None)
    if isinstance(data, dict) and data.get("label"):
        return str(data["label"])
    return str(getattr(node, "label", None) or getattr(node, "id", ""))


class NodePosition(BaseModel):
    x: float
    y: float


class ArchitectureNode(BaseModel):
    id: str
    type: str = "custom"
    label: str = ""
    position: NodePosition = NodePosition(x=0, y=0)
    config: dict[str, Any] = {}
    data: dict[str, Any] = {}

    @model_validator(mode="after")
    def populate_from_data(self) -> "ArchitectureNode":
        if not self.label and isinstance(self.data, dict) and self.data.get("label"):
            self.label = str(self.data["label"])
        if not self.config and isinstance(self.data, dict) and isinstance(self.data.get("config"), dict):
            self.config = dict(self.data["config"])
        if not self.label:
            self.label = self.id
        return self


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
    settings: SimulationSettings = SimulationSettings(
        trafficPattern=TrafficPattern(type="constant", rate=1000), duration=60.0
    )
    metadata: dict[str, Any] = {}

    @model_validator(mode="before")
    @classmethod
    def ensure_settings(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "settings" not in data or data["settings"] is None:
                data["settings"] = {
                    "trafficPattern": {"type": "constant", "rate": 1000},
                    "duration": 60.0,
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

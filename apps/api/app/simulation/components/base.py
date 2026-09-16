from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any


@dataclass
class ComponentResult:
    throughput: float
    latency_mean: float
    latency_std: float
    error_rate: float
    utilization: float
    queue_depth: float
    dropped: float

class BaseComponentSimulator(ABC):
    def __init__(self, config: dict[str, Any]):
        self.config = config
        
    @abstractmethod
    def process(self, arrival_rate: float, time_step: float) -> ComponentResult:
        pass

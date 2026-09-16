from abc import ABC, abstractmethod

from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse


class CostProvider(ABC):
    @abstractmethod
    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        pass

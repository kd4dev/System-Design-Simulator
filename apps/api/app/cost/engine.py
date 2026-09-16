from app.cost.providers.aws import AWSCostProvider
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse


class CostEngine:
    def __init__(self):
        self.providers = {
            "aws": AWSCostProvider()
        }
        
    def estimate(self, architecture: ArchitectureDefinition, provider_name: str) -> CostEstimateResponse:
        provider = self.providers.get(provider_name.lower(), self.providers["aws"])
        return provider.estimate(architecture)

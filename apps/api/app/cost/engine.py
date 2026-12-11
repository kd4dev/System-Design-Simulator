from app.cost.providers.aws import AWSCostProvider
from app.cost.providers.azure import AzureCostProvider
from app.cost.providers.gcp import GCPCostProvider
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse


class CostEngine:
    def __init__(self):
        self.providers = {
            "aws": AWSCostProvider(),
            "gcp": GCPCostProvider(),
            "azure": AzureCostProvider(),
        }

    def estimate(self, architecture: ArchitectureDefinition, provider_name: str) -> CostEstimateResponse:
        provider = self.providers.get(provider_name.lower(), self.providers["aws"])
        return provider.estimate(architecture)

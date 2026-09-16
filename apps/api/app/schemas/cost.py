from pydantic import BaseModel

from app.schemas.architecture import ArchitectureDefinition


class CostEstimateRequest(BaseModel):
    architecture: ArchitectureDefinition
    provider: str

class CostLineItem(BaseModel):
    component_id: str
    component_type: str
    component_label: str
    resource_description: str
    monthly_cost: float
    details: str = ''

class CostEstimateResponse(BaseModel):
    provider: str
    line_items: list[CostLineItem]
    total_monthly: float
    total_yearly: float
    currency: str = 'USD'
    disclaimer: str = 'Approximate pricing for estimation purposes only.'

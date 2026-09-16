import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/cost/__init__.py": "",
    "app/cost/providers/__init__.py": "",
    
    "app/cost/providers/base.py": """from abc import ABC, abstractmethod
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse

class CostProvider(ABC):
    @abstractmethod
    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        pass
""",

    "app/cost/providers/aws.py": """from app.cost.providers.base import CostProvider
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse, CostLineItem

class AWSCostProvider(CostProvider):
    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        line_items = []
        total_monthly = 0.0
        
        for node in architecture.nodes:
            item = None
            if node.type == "service":
                replicas = node.config.get("replicas", 1)
                cost = replicas * 35.0  # Approx for t3.medium
                item = CostLineItem(
                    component_id=node.id,
                    component_type=node.type,
                    component_label=node.label,
                    resource_description=f"{replicas}x t3.medium EC2 instances",
                    monthly_cost=cost
                )
            elif node.type == "database":
                cost = 150.0  # Approx for db.m5.large
                item = CostLineItem(
                    component_id=node.id,
                    component_type=node.type,
                    component_label=node.label,
                    resource_description="1x db.m5.large RDS instance",
                    monthly_cost=cost
                )
            elif node.type == "cache":
                cost = 55.0  # Approx for cache.t3.medium
                item = CostLineItem(
                    component_id=node.id,
                    component_type=node.type,
                    component_label=node.label,
                    resource_description="1x cache.t3.medium ElastiCache",
                    monthly_cost=cost
                )
            elif node.type == "gateway":
                cost = 25.0
                item = CostLineItem(
                    component_id=node.id,
                    component_type=node.type,
                    component_label=node.label,
                    resource_description="API Gateway (base capacity)",
                    monthly_cost=cost
                )
                
            if item:
                line_items.append(item)
                total_monthly += item.monthly_cost
                
        return CostEstimateResponse(
            provider="AWS",
            line_items=line_items,
            total_monthly=total_monthly,
            total_yearly=total_monthly * 12,
            currency="USD"
        )
""",

    "app/cost/engine.py": """from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse
from app.cost.providers.aws import AWSCostProvider

class CostEngine:
    def __init__(self):
        self.providers = {
            "aws": AWSCostProvider()
        }
        
    def estimate(self, architecture: ArchitectureDefinition, provider_name: str) -> CostEstimateResponse:
        provider = self.providers.get(provider_name.lower(), self.providers["aws"])
        return provider.estimate(architecture)
""",

    "app/api/cost.py": """from fastapi import APIRouter, Depends, status
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.cost import CostEstimateRequest, CostEstimateResponse
from app.cost.engine import CostEngine
from app.services.project import ProjectService

router = APIRouter(prefix="/api/cost", tags=["cost"])

@router.post("/estimate", response_model=CostEstimateResponse)
async def get_cost_estimate(req: CostEstimateRequest, user: User = Depends(get_current_user)):
    engine = CostEngine()
    return engine.estimate(req.architecture, req.provider)

@router.get("/estimates/{project_id}")
async def get_project_estimates(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    # Mock return for DB estimates
    return []
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("Cost engine created")

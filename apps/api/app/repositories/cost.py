import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.cost_estimate import CostEstimate


class CostRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, estimate_id: uuid.UUID) -> CostEstimate | None:
        result = await self.db.execute(select(CostEstimate).where(CostEstimate.id == estimate_id))
        return result.scalar_one_or_none()

    async def get_all_by_project(self, project_id: uuid.UUID) -> list[CostEstimate]:
        result = await self.db.execute(select(CostEstimate).where(CostEstimate.project_id == project_id))
        return list(result.scalars().all())

    async def create(self, estimate: CostEstimate) -> CostEstimate:
        self.db.add(estimate)
        await self.db.commit()
        await self.db.refresh(estimate)
        return estimate

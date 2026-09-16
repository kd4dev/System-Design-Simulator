import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.simulation import Simulation, SimulationStatus
from app.models.simulation_result import SimulationResult


class SimulationRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, simulation_id: uuid.UUID) -> Simulation | None:
        result = await self.db.execute(select(Simulation).where(Simulation.id == simulation_id))
        return result.scalar_one_or_none()

    async def get_all_by_project(self, project_id: uuid.UUID) -> list[Simulation]:
        result = await self.db.execute(select(Simulation).where(Simulation.project_id == project_id))
        return list(result.scalars().all())

    async def create(self, simulation: Simulation) -> Simulation:
        self.db.add(simulation)
        await self.db.commit()
        await self.db.refresh(simulation)
        return simulation

    async def update_status(self, simulation: Simulation, status: SimulationStatus) -> Simulation:
        simulation.status = status
        await self.db.commit()
        await self.db.refresh(simulation)
        return simulation

    async def save_results(self, result: SimulationResult) -> SimulationResult:
        self.db.add(result)
        await self.db.commit()
        await self.db.refresh(result)
        return result
    
    async def get_result_by_simulation_id(self, simulation_id: uuid.UUID) -> SimulationResult | None:
        result = await self.db.execute(select(SimulationResult).where(SimulationResult.simulation_id == simulation_id))
        return result.scalar_one_or_none()

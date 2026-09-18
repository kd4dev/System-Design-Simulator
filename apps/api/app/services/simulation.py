import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppException, NotFoundException
from app.models.simulation import Simulation, SimulationStatus
from app.models.simulation_result import SimulationResult
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.repositories.simulation import SimulationRepository
from app.schemas.simulation import SimulationCreate
from app.services.validation import ValidationService
from app.simulation.engine import SimulationEngine


class SimulationService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.sim_repo = SimulationRepository(db)
        self.proj_repo = ProjectRepository(db)
        self.validator = ValidationService()

    async def create_simulation(self, user: User, data: SimulationCreate) -> Simulation:
        """Create and run simulation synchronously (no Celery)."""
        project = await self.proj_repo.get_by_id(data.project_id)
        if not project or project.user_id != user.id:
            raise NotFoundException("Project not found")

        validation = self.validator.validate_architecture(project.architecture)
        if not validation.valid:
            error_msg = ", ".join([e.message for e in validation.errors])
            raise AppException(status_code=400, detail=f"Architecture is invalid: {error_msg}")

        sim = Simulation(
            project_id=data.project_id,
            user_id=user.id,
            name=data.name,
            config=data.config,
            architecture_snapshot=project.architecture,
            status=SimulationStatus.running,
        )
        sim = await self.sim_repo.create(sim)

        # Run simulation synchronously
        try:
            architecture = dict(project.architecture) if project.architecture else {}
            if "settings" not in architecture:
                architecture["settings"] = {}
            settings = architecture.get("settings", {})
            if isinstance(settings, str):
                settings = {}

            # Merge config from request into architecture settings
            config = data.config or {}
            settings["trafficPattern"] = {
                "type": config.get("trafficPattern", "constant"),
                "rate": config.get("rate", 1000),
            }
            settings["duration"] = config.get("duration", 60)
            settings["seed"] = config.get("seed", 42)
            architecture["settings"] = settings

            engine = SimulationEngine(architecture)
            result_data = engine.run()

            # Store results
            result = SimulationResult(
                simulation_id=sim.id,
                summary_metrics=result_data.get("summary_metrics", {}),
                time_series=result_data.get("time_series", []),
                node_metrics=result_data.get("node_metrics", {}),
                bottlenecks=result_data.get("bottlenecks", []),
            )
            self.db.add(result)
            sim = await self.sim_repo.update_status(sim, SimulationStatus.completed)
        except Exception as e:
            sim = await self.sim_repo.update_status(sim, SimulationStatus.failed)
            raise AppException(status_code=500, detail=f"Simulation failed: {str(e)}")

        return sim

    async def get_simulation(self, user: User, sim_id: uuid.UUID) -> Simulation:
        sim = await self.sim_repo.get_by_id(sim_id)
        if not sim or sim.user_id != user.id:
            raise NotFoundException("Simulation not found")
        return sim

    async def get_results(self, user: User, sim_id: uuid.UUID) -> SimulationResult:
        sim = await self.get_simulation(user, sim_id)
        result = await self.sim_repo.get_result_by_simulation_id(sim_id)
        if not result:
            raise NotFoundException("Results not ready")
        return result

    async def cancel_simulation(self, user: User, sim_id: uuid.UUID) -> Simulation:
        sim = await self.get_simulation(user, sim_id)
        if sim.status in [SimulationStatus.queued, SimulationStatus.running]:
            return await self.sim_repo.update_status(sim, SimulationStatus.cancelled)
        return sim

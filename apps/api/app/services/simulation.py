import asyncio
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.core.exceptions import AppException, ForbiddenException, NotFoundException
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.repositories.simulation import SimulationRepository
from app.schemas.simulation import SimulationCreate
from app.services.validation import ValidationService
from app.simulation.engine import SimulationEngine


def merge_simulation_config(architecture: dict[str, Any], config: dict[str, Any] | None) -> dict[str, Any]:
    """Return a copy of ``architecture`` with simulation ``config`` merged into ``settings``."""
    arch_copy = dict(architecture) if architecture else {}
    existing_settings = arch_copy.get("settings")
    settings = dict(existing_settings) if isinstance(existing_settings, dict) else {}

    cfg = config or {}
    if cfg or "trafficPattern" not in settings:
        pattern_type = cfg.get("trafficPattern", "constant")
        rate = cfg.get("rate", cfg.get("requestsPerSecond", 1000))
        tp: dict[str, Any] = {"type": pattern_type, "rate": rate}
        for field in (
            "start_rate",
            "end_rate",
            "base_rate",
            "burst_rate",
            "burst_duration",
            "burst_interval",
            "spike_rate",
            "spike_at",
            "segments",
        ):
            if field in cfg and cfg[field] is not None:
                tp[field] = cfg[field]
        settings["trafficPattern"] = tp

    if "duration" in cfg or "duration" not in settings:
        settings["duration"] = cfg.get("duration", 60)
    if "seed" in cfg or "seed" not in settings:
        settings["seed"] = cfg.get("seed", 42)
    if "timeStep" in cfg:
        settings["timeStep"] = cfg["timeStep"]

    arch_copy["settings"] = settings
    return arch_copy


class SimulationService:
    def __init__(self, db: AsyncDatabase):
        self.db = db
        self.sim_repo = SimulationRepository(db)
        self.proj_repo = ProjectRepository(db)
        self.validator = ValidationService()

    async def create_simulation(self, user: User, data: SimulationCreate) -> dict[str, Any]:
        project = await self.proj_repo.get_by_id(data.project_id)
        if not project:
            raise NotFoundException("Project not found")
        if project.get("user_id") != user.id:
            raise ForbiddenException("Not authorized to access this project")

        architecture = project.get("architecture", {})
        validation = self.validator.validate_architecture(architecture)
        if not validation.valid:
            error_msg = ", ".join([e.message for e in validation.errors])
            raise AppException(status_code=400, detail=f"Architecture is invalid: {error_msg}")

        sim_doc = {
            "project_id": data.project_id,
            "user_id": user.id,
            "name": data.name,
            "config": data.config,
            "architecture_snapshot": architecture,
            "status": "running",
        }
        sim = await self.sim_repo.create(sim_doc)

        try:
            arch_copy = merge_simulation_config(architecture, data.config)
            engine = SimulationEngine(arch_copy)
            result_data = await asyncio.to_thread(engine.run)
            sim = await self.sim_repo.update_status(sim["id"], "completed", results=result_data)
        except Exception as e:
            await self.sim_repo.update_status(sim["id"], "failed")
            raise AppException(status_code=500, detail=f"Simulation failed: {e!s}") from e

        return sim or {}

    async def run_and_persist_sync(
        self, user: User, project: dict[str, Any], config: dict[str, Any]
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """Validate, run simulation off the event loop, persist history, and return (results, merged_arch)."""
        arch = project.get("architecture", {})
        validation = self.validator.validate_architecture(arch)
        if not validation.valid:
            error_msg = "; ".join([e.message for e in validation.errors])
            raise AppException(status_code=400, detail=f"Architecture is invalid: {error_msg}")

        merged_arch = merge_simulation_config(arch, config)
        engine = SimulationEngine(merged_arch)
        sim_results = await asyncio.to_thread(engine.run)

        pattern_type = str(config.get("trafficPattern", "constant"))
        rate = config.get("rate", config.get("requestsPerSecond", 1000))
        await self.sim_repo.create({
            "project_id": project["id"],
            "user_id": user.id,
            "name": config.get("name", f"Run {pattern_type.capitalize()} ({rate} rps)"),
            "config": config,
            "architecture_snapshot": merged_arch,
            "status": "completed",
            "results": sim_results,
        })
        return sim_results, merged_arch

    async def get_simulation(self, user: User, sim_id: str) -> dict[str, Any]:
        sim = await self.sim_repo.get_by_id(sim_id)
        if not sim:
            raise NotFoundException("Simulation not found")
        if sim.get("user_id") != user.id:
            raise ForbiddenException("Not authorized to access this simulation")
        return sim

    async def get_results(self, user: User, sim_id: str) -> dict[str, Any]:
        sim = await self.get_simulation(user, sim_id)
        if "results" not in sim or not sim["results"]:
            raise NotFoundException("Results not ready")
        results = dict(sim["results"])
        results["id"] = sim["id"]
        results["simulation_id"] = sim["id"]
        return results

    async def cancel_simulation(self, user: User, sim_id: str) -> dict[str, Any]:
        sim = await self.get_simulation(user, sim_id)
        if sim.get("status") in ("queued", "running"):
            updated = await self.sim_repo.update_status(sim["id"], "cancelled")
            return updated or sim
        return sim

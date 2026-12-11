from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.repositories.simulation import SimulationRepository
from app.schemas.project import ProjectCreate, ProjectUpdate


class ProjectService:
    def __init__(self, db: AsyncDatabase):
        self.repo = ProjectRepository(db)
        self.sim_repo = SimulationRepository(db)

    async def create_project(self, user: User, data: ProjectCreate) -> dict[str, Any]:
        doc = {
            "user_id": user.id,
            "name": data.name,
            "description": data.description or "",
            "architecture": data.architecture or {"nodes": [], "edges": [], "settings": {}},
            "settings": {},
        }
        return await self.repo.create(doc)

    async def get_project(self, user: User, project_id: str) -> dict[str, Any]:
        project = await self.repo.get_by_id(project_id)
        if not project:
            raise NotFoundException("Project not found")
        if project.get("user_id") != user.id:
            raise ForbiddenException("Not authorized to access this project")
        return project

    async def list_projects(self, user: User) -> list[dict[str, Any]]:
        return await self.repo.get_all_by_user(user.id)

    async def update_project(self, user: User, project_id: str, data: ProjectUpdate) -> dict[str, Any]:
        project = await self.get_project(user, project_id)
        updates: dict[str, Any] = {}
        if data.name is not None:
            updates["name"] = data.name
        if data.description is not None:
            updates["description"] = data.description
        if data.architecture is not None:
            updates["architecture"] = data.architecture
        if data.settings is not None:
            updates["settings"] = data.settings

        updated = await self.repo.update(project_id, updates)
        return updated or project

    async def delete_project(self, user: User, project_id: str) -> None:
        await self.get_project(user, project_id)
        await self.sim_repo.delete_by_project(project_id, user_id=user.id)
        await self.repo.delete(project_id)

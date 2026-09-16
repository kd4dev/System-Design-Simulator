import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.project import Project
from app.models.user import User
from app.repositories.project import ProjectRepository
from app.schemas.project import ProjectCreate, ProjectUpdate


class ProjectService:
    def __init__(self, db: AsyncSession):
        self.repo = ProjectRepository(db)

    async def create_project(self, user: User, data: ProjectCreate) -> Project:
        project = Project(
            user_id=user.id,
            name=data.name,
            description=data.description,
            architecture=data.architecture
        )
        return await self.repo.create(project)

    async def get_project(self, user: User, project_id: uuid.UUID) -> Project:
        project = await self.repo.get_by_id(project_id)
        if not project:
            raise NotFoundException("Project not found")
        if project.user_id != user.id:
            raise ForbiddenException("Not authorized to access this project")
        return project

    async def list_projects(self, user: User) -> list[Project]:
        return await self.repo.get_all_by_user(user.id)

    async def update_project(self, user: User, project_id: uuid.UUID, data: ProjectUpdate) -> Project:
        project = await self.get_project(user, project_id)
        if data.name is not None:
            project.name = data.name
        if data.description is not None:
            project.description = data.description
        if data.architecture is not None:
            project.architecture = data.architecture
        if data.settings is not None:
            project.settings = data.settings
        return await self.repo.update(project)

    async def delete_project(self, user: User, project_id: uuid.UUID) -> None:
        project = await self.get_project(user, project_id)
        await self.repo.delete(project)

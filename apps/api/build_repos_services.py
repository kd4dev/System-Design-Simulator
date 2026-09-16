import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/repositories/__init__.py": "",
    
    "app/repositories/user.py": """from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from app.models.user import User

class UserRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, user_id) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()
        
    async def get_by_email(self, email: str) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()
        
    async def get_by_username(self, username: str) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()
        
    async def create(self, user: User) -> User:
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user
""",

    "app/repositories/project.py": """from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import uuid
from app.models.project import Project

class ProjectRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, project_id: uuid.UUID) -> Optional[Project]:
        result = await self.db.execute(select(Project).where(Project.id == project_id))
        return result.scalar_one_or_none()

    async def get_all_by_user(self, user_id: uuid.UUID) -> List[Project]:
        result = await self.db.execute(select(Project).where(Project.user_id == user_id))
        return list(result.scalars().all())

    async def create(self, project: Project) -> Project:
        self.db.add(project)
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def update(self, project: Project) -> Project:
        await self.db.commit()
        await self.db.refresh(project)
        return project

    async def delete(self, project: Project) -> None:
        await self.db.delete(project)
        await self.db.commit()
""",

    "app/repositories/simulation.py": """from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import uuid
from app.models.simulation import Simulation, SimulationStatus
from app.models.simulation_result import SimulationResult

class SimulationRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, simulation_id: uuid.UUID) -> Optional[Simulation]:
        result = await self.db.execute(select(Simulation).where(Simulation.id == simulation_id))
        return result.scalar_one_or_none()

    async def get_all_by_project(self, project_id: uuid.UUID) -> List[Simulation]:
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
    
    async def get_result_by_simulation_id(self, simulation_id: uuid.UUID) -> Optional[SimulationResult]:
        result = await self.db.execute(select(SimulationResult).where(SimulationResult.simulation_id == simulation_id))
        return result.scalar_one_or_none()
""",

    "app/repositories/cost.py": """from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import uuid
from app.models.cost_estimate import CostEstimate

class CostRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_by_id(self, estimate_id: uuid.UUID) -> Optional[CostEstimate]:
        result = await self.db.execute(select(CostEstimate).where(CostEstimate.id == estimate_id))
        return result.scalar_one_or_none()

    async def get_all_by_project(self, project_id: uuid.UUID) -> List[CostEstimate]:
        result = await self.db.execute(select(CostEstimate).where(CostEstimate.project_id == project_id))
        return list(result.scalars().all())

    async def create(self, estimate: CostEstimate) -> CostEstimate:
        self.db.add(estimate)
        await self.db.commit()
        await self.db.refresh(estimate)
        return estimate
""",

    "app/services/__init__.py": "",

    "app/services/auth.py": """from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.user import UserRepository
from app.models.user import User
from app.schemas.auth import RegisterRequest, LoginRequest
from app.core.security import hash_password, verify_password, create_access_token
from app.core.exceptions import ValidationException

class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.user_repo = UserRepository(db)

    async def register(self, req: RegisterRequest) -> tuple[User, str]:
        if await self.user_repo.get_by_email(req.email):
            raise ValidationException("Email already registered")
        if await self.user_repo.get_by_username(req.username):
            raise ValidationException("Username already taken")
            
        user = User(
            email=req.email,
            username=req.username,
            hashed_password=hash_password(req.password)
        )
        user = await self.user_repo.create(user)
        access_token = create_access_token(data={"sub": str(user.id)})
        return user, access_token

    async def login(self, req: LoginRequest) -> str:
        user = await self.user_repo.get_by_email(req.email)
        if not user or not verify_password(req.password, user.hashed_password):
            raise ValidationException("Invalid email or password")
        return create_access_token(data={"sub": str(user.id)})
""",

    "app/services/project.py": """from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from typing import List
from app.repositories.project import ProjectRepository
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate
from app.core.exceptions import NotFoundException, ForbiddenException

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

    async def list_projects(self, user: User) -> List[Project]:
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
""",

    "app/services/validation.py": """from app.schemas.architecture import ArchitectureDefinition, ValidationResult, ValidationError

class ValidationService:
    def validate_architecture(self, architecture: dict) -> ValidationResult:
        errors = []
        warnings = []
        
        nodes = architecture.get("nodes", [])
        edges = architecture.get("edges", [])
        node_ids = {n["id"] for n in nodes}
        
        if not nodes:
            errors.append(ValidationError(severity="error", message="Architecture has no nodes"))
            return ValidationResult(valid=False, errors=errors, warnings=warnings)
            
        has_client = any(n.get("type") == "client" for n in nodes)
        if not has_client:
            warnings.append(ValidationError(severity="warning", message="No client/entry point detected"))
            
        # Check edges
        target_counts = {n_id: 0 for n_id in node_ids}
        source_counts = {n_id: 0 for n_id in node_ids}
        
        for e in edges:
            src = e.get("source")
            tgt = e.get("target")
            if src not in node_ids:
                errors.append(ValidationError(severity="error", message=f"Edge references unknown source {src}", edgeId=e.get("id")))
            else:
                source_counts[src] += 1
                
            if tgt not in node_ids:
                errors.append(ValidationError(severity="error", message=f"Edge references unknown target {tgt}", edgeId=e.get("id")))
            else:
                target_counts[tgt] += 1
                
        # Check disconnected
        for n in nodes:
            n_id = n["id"]
            n_type = n.get("type")
            if n_type != "client" and target_counts[n_id] == 0:
                warnings.append(ValidationError(severity="warning", message="Node is unreachable", nodeId=n_id))
            if n_type != "database" and source_counts[n_id] == 0 and target_counts[n_id] > 0:
                warnings.append(ValidationError(severity="warning", message="Node does not send traffic anywhere", nodeId=n_id))
                
        valid = len(errors) == 0
        return ValidationResult(valid=valid, errors=errors, warnings=warnings)
""",

    "app/services/simulation.py": """from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from typing import List, Optional
from app.repositories.simulation import SimulationRepository
from app.repositories.project import ProjectRepository
from app.models.simulation import Simulation, SimulationStatus
from app.models.simulation_result import SimulationResult
from app.models.user import User
from app.schemas.simulation import SimulationCreate
from app.core.exceptions import NotFoundException, ForbiddenException
# from app.workers.simulation_task import run_simulation_task

class SimulationService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.sim_repo = SimulationRepository(db)
        self.proj_repo = ProjectRepository(db)

    async def create_simulation(self, user: User, data: SimulationCreate) -> Simulation:
        project = await self.proj_repo.get_by_id(data.project_id)
        if not project or project.user_id != user.id:
            raise NotFoundException("Project not found")
            
        sim = Simulation(
            project_id=data.project_id,
            user_id=user.id,
            name=data.name,
            config=data.config,
            architecture_snapshot=project.architecture,
            status=SimulationStatus.queued
        )
        sim = await self.sim_repo.create(sim)
        
        # Dispatch celery task (commented for now to avoid import loop in this mock)
        # run_simulation_task.delay(str(sim.id))
        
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
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("Repositories and services created")

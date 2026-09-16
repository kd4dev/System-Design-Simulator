import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/api/__init__.py": "",
    
    "app/api/auth.py": """from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.services.auth import AuthService
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserResponse
from app.models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=TokenResponse)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)):
    svc = AuthService(db)
    user, token = await svc.register(req)
    return TokenResponse(access_token=token, token_type="bearer")

@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)):
    svc = AuthService(db)
    token = await svc.login(req)
    return TokenResponse(access_token=token, token_type="bearer")

@router.get("/me", response_model=UserResponse)
async def get_me(user: User = Depends(get_current_user)):
    return user
""",

    "app/api/projects.py": """from fastapi import APIRouter, Depends, status
from typing import List
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse
from app.schemas.architecture import ValidationResult
from app.services.project import ProjectService
from app.services.validation import ValidationService

router = APIRouter(prefix="/api/projects", tags=["projects"])

@router.get("", response_model=List[ProjectListResponse])
async def list_projects(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.list_projects(user)

@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(req: ProjectCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.create_project(user, req)

@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.get_project(user, project_id)

@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(project_id: uuid.UUID, req: ProjectUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    return await svc.update_project(user, project_id, req)

@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    await svc.delete_project(user, project_id)

@router.post("/{project_id}/validate", response_model=ValidationResult)
async def validate_architecture(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, project_id)
    val_svc = ValidationService()
    return val_svc.validate_architecture(project.architecture)
""",

    "app/api/simulations.py": """from fastapi import APIRouter, Depends, status
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.simulation import SimulationCreate, SimulationResponse, SimulationResultResponse
from app.services.simulation import SimulationService
from app.repositories.simulation import SimulationRepository

router = APIRouter(prefix="/api/simulations", tags=["simulations"])

@router.post("", response_model=SimulationResponse, status_code=status.HTTP_201_CREATED)
async def create_simulation(req: SimulationCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    return await svc.create_simulation(user, req)

@router.get("/{sim_id}", response_model=SimulationResponse)
async def get_simulation(sim_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    return await svc.get_simulation(user, sim_id)

@router.post("/{sim_id}/cancel", response_model=SimulationResponse)
async def cancel_simulation(sim_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    return await svc.cancel_simulation(user, sim_id)

@router.get("/{sim_id}/results", response_model=SimulationResultResponse)
async def get_simulation_results(sim_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    return await svc.get_results(user, sim_id)
    
@router.get("/project/{project_id}", response_model=list[SimulationResponse])
async def get_project_simulations(project_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    repo = SimulationRepository(db)
    return await repo.get_all_by_project(project_id)
""",

    "app/api/learning.py": """from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.learning import LearningTopic
from app.services.learning import LearningService

router = APIRouter(prefix="/api/learning", tags=["learning"])
svc = LearningService()

@router.get("", response_model=List[LearningTopic])
async def get_topics():
    return svc.get_all()

@router.get("/{topic_id}", response_model=LearningTopic)
async def get_topic(topic_id: str):
    topic = svc.get_by_id(topic_id)
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    return topic
""",

    "app/api/templates.py": """from fastapi import APIRouter, HTTPException
from typing import List
from app.schemas.template import TemplateResponse
from app.services.templates import TemplateService

router = APIRouter(prefix="/api/templates", tags=["templates"])
svc = TemplateService()

@router.get("", response_model=List[TemplateResponse])
async def get_templates():
    return svc.get_all()

@router.get("/{tmpl_id}", response_model=TemplateResponse)
async def get_template(tmpl_id: str):
    tmpl = svc.get_by_id(tmpl_id)
    if not tmpl:
        raise HTTPException(status_code=404, detail="Template not found")
    return tmpl
""",

    "app/api/import_export.py": """from fastapi import APIRouter, Depends, HTTPException
import uuid
import yaml
import json
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.import_export import ImportRequest, ExportRequest, ExportResponse
from app.services.project import ProjectService

router = APIRouter(prefix="/api", tags=["import_export"])

@router.post("/import")
async def import_architecture(req: ImportRequest, user: User = Depends(get_current_user)):
    data = req.data
    if req.format == "yaml" and isinstance(data, str):
        data = yaml.safe_load(data)
    elif req.format == "json" and isinstance(data, str):
        data = json.loads(data)
    return {"message": "Import parsed successfully", "architecture": data}

@router.post("/export", response_model=ExportResponse)
async def export_architecture(req: ExportRequest, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = ProjectService(db)
    project = await svc.get_project(user, req.project_id)
    
    data = project.architecture
    if req.format == "yaml":
        data = yaml.dump(data)
    elif req.format == "json":
        data = json.dumps(data, indent=2)
        
    return ExportResponse(
        data=data,
        format=req.format,
        filename=f"{project.name.replace(' ', '_')}.{req.format}"
    )
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("API routers created")

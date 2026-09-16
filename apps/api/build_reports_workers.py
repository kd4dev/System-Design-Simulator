import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/reports/__init__.py": "",
    "app/reports/generator.py": """import io
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

class ReportGenerator:
    def generate(self, simulation_result: dict) -> bytes:
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=letter)
        c.drawString(100, 750, "Simulation Report")
        c.drawString(100, 730, f"Total Snapshots: {simulation_result.get('summary_metrics', {}).get('total_snapshots', 0)}")
        
        y = 700
        c.drawString(100, y, "Bottlenecks:")
        y -= 20
        for b in simulation_result.get('bottlenecks', []):
            c.drawString(120, y, f"- {b.get('node_label')}: {b.get('reason')}")
            y -= 20
            
        c.save()
        return buffer.getvalue()
""",
    "app/api/reports.py": """from fastapi import APIRouter, Depends, Response
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.simulation import SimulationService
from app.reports.generator import ReportGenerator

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.post("/generate/{sim_id}")
async def generate_report(sim_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    result = await svc.get_results(user, sim_id)
    
    gen = ReportGenerator()
    pdf_bytes = gen.generate(result.model_dump())
    
    return Response(content=pdf_bytes, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=report_{sim_id}.pdf"})
""",
    "app/workers/__init__.py": "",
    "app/workers/celery_app.py": """from celery import Celery
from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "sysdesign",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND
)
celery_app.conf.task_routes = {"app.workers.*": {"queue": "simulations"}}
""",
    "app/workers/simulation_task.py": """import asyncio
from typing import Dict, Any
from app.workers.celery_app import celery_app
from app.simulation.engine import SimulationEngine
from app.core.database import async_session_maker
from app.repositories.simulation import SimulationRepository
from app.models.simulation import SimulationStatus
from app.models.simulation_result import SimulationResult

async def _run_sim(sim_id: str):
    async with async_session_maker() as db:
        repo = SimulationRepository(db)
        sim = await repo.get_by_id(sim_id)
        if not sim: return
        
        sim = await repo.update_status(sim, SimulationStatus.running)
        
        engine = SimulationEngine(sim.architecture_snapshot)
        engine.arch.settings.duration = sim.config.get("duration", 60)
        
        result_data = engine.run()
        
        sim_res = SimulationResult(
            simulation_id=sim.id,
            summary_metrics=result_data["summary_metrics"],
            time_series=result_data["time_series"],
            node_metrics=result_data["node_metrics"],
            bottlenecks=result_data["bottlenecks"]
        )
        await repo.save_results(sim_res)
        await repo.update_status(sim, SimulationStatus.completed)

@celery_app.task
def run_simulation_task(sim_id: str):
    asyncio.run(_run_sim(sim_id))
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("Reports and workers created")

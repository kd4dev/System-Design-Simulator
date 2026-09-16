import uuid

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.reports.generator import ReportGenerator
from app.services.simulation import SimulationService

router = APIRouter(prefix="/api/reports", tags=["reports"])

@router.post("/generate/{sim_id}")
async def generate_report(sim_id: uuid.UUID, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    svc = SimulationService(db)
    result = await svc.get_results(user, sim_id)
    
    res_dict = {
        "id": str(result.id),
        "simulation_id": str(result.simulation_id),
        "summary_metrics": result.summary_metrics or {},
        "time_series": result.time_series or [],
        "node_metrics": result.node_metrics or {},
        "bottlenecks": result.bottlenecks or [],
    }
    gen = ReportGenerator()
    pdf_bytes = gen.generate(res_dict)
    
    return Response(content=pdf_bytes, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=report_{sim_id}.pdf"})

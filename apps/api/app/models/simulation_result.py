import uuid
from datetime import UTC, datetime

from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class SimulationResult(Base):
    __tablename__ = "simulation_results"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    simulation_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("simulations.id", ondelete="CASCADE"))
    summary_metrics: Mapped[dict] = mapped_column(type_=JSONB, default=dict)
    time_series: Mapped[list] = mapped_column(type_=JSONB, default=list)
    node_metrics: Mapped[dict] = mapped_column(type_=JSONB, default=dict)
    bottlenecks: Mapped[list] = mapped_column(type_=JSONB, default=list)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.utcnow())

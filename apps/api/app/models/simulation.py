import enum
import uuid
from datetime import UTC, datetime

from sqlalchemy import Enum, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class SimulationStatus(str, enum.Enum):
    queued = "queued"
    running = "running"
    completed = "completed"
    failed = "failed"
    cancelled = "cancelled"

class Simulation(Base):
    __tablename__ = "simulations"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column()
    status: Mapped[SimulationStatus] = mapped_column(Enum(SimulationStatus, native_enum=False), default=SimulationStatus.queued)
    config: Mapped[dict] = mapped_column(type_=JSONB, default=dict)
    architecture_snapshot: Mapped[dict] = mapped_column(type_=JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.utcnow())
    started_at: Mapped[datetime] = mapped_column(nullable=True)
    completed_at: Mapped[datetime] = mapped_column(nullable=True)

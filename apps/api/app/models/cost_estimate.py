import uuid
from datetime import UTC, datetime

from sqlalchemy import ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class CostEstimate(Base):
    __tablename__ = "cost_estimates"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    project_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("projects.id"))
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"))
    provider: Mapped[str] = mapped_column()
    architecture_snapshot: Mapped[dict] = mapped_column(type_=JSONB, default=dict)
    line_items: Mapped[list] = mapped_column(type_=JSONB, default=list)
    total_monthly_cost: Mapped[float] = mapped_column(default=0.0)
    total_yearly_cost: Mapped[float] = mapped_column(default=0.0)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.utcnow())

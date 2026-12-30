from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, String, Text, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDPrimaryKeyMixin

if TYPE_CHECKING:
    from app.models.department import Department
    from app.models.employee import Employee


class JobRole(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "job_roles"
    __table_args__ = (UniqueConstraint("title", "department_id", name="uq_job_role_title_dept"),)

    title: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    code: Mapped[str] = mapped_column(String(24), unique=True, index=True, nullable=False)
    level: Mapped[str] = mapped_column(String(40), default="Mid", nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    department_id: Mapped[UUID | None] = mapped_column(
        Uuid,
        ForeignKey("departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    department: Mapped["Department | None"] = relationship(back_populates="roles")
    employees: Mapped[list["Employee"]] = relationship(back_populates="role")

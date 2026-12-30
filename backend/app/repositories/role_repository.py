from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.department import Department
from app.models.employee import Employee
from app.models.role import JobRole


class RoleRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_all(
        self,
        *,
        department_id: UUID | None = None,
    ) -> list[tuple[JobRole, str | None, int]]:
        stmt = (
            select(
                JobRole,
                Department.name.label("department_name"),
                func.count(Employee.id).label("employee_count"),
            )
            .outerjoin(Department, Department.id == JobRole.department_id)
            .outerjoin(Employee, Employee.role_id == JobRole.id)
            .group_by(JobRole.id, Department.name)
            .order_by(JobRole.title.asc())
        )
        if department_id:
            stmt = stmt.where(JobRole.department_id == department_id)
        result = await self.session.execute(stmt)
        return [(row[0], row[1], int(row[2])) for row in result.all()]

    async def get_by_id(self, role_id: UUID) -> JobRole | None:
        result = await self.session.execute(select(JobRole).where(JobRole.id == role_id))
        return result.scalar_one_or_none()

    async def get_with_meta(self, role_id: UUID) -> tuple[JobRole, str | None, int] | None:
        stmt = (
            select(
                JobRole,
                Department.name.label("department_name"),
                func.count(Employee.id).label("employee_count"),
            )
            .outerjoin(Department, Department.id == JobRole.department_id)
            .outerjoin(Employee, Employee.role_id == JobRole.id)
            .where(JobRole.id == role_id)
            .group_by(JobRole.id, Department.name)
        )
        result = await self.session.execute(stmt)
        row = result.first()
        if not row:
            return None
        return (row[0], row[1], int(row[2]))

    async def get_by_code(self, code: str, *, exclude_id: UUID | None = None) -> JobRole | None:
        stmt = select(JobRole).where(func.lower(JobRole.code) == code.strip().lower())
        if exclude_id:
            stmt = stmt.where(JobRole.id != exclude_id)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def count_all(self) -> int:
        result = await self.session.execute(select(func.count(JobRole.id)))
        return int(result.scalar_one())

    async def create(self, role: JobRole) -> JobRole:
        self.session.add(role)
        await self.session.flush()
        await self.session.refresh(role)
        return role

    async def delete(self, role: JobRole) -> None:
        await self.session.delete(role)
        await self.session.flush()

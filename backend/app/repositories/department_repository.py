from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.department import Department
from app.models.employee import Employee


class DepartmentRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_all(self, *, include_inactive: bool = True) -> list[tuple[Department, int]]:
        stmt = (
            select(Department, func.count(Employee.id).label("employee_count"))
            .outerjoin(Employee, Employee.department_id == Department.id)
            .group_by(Department.id)
            .order_by(Department.name.asc())
        )
        if not include_inactive:
            stmt = stmt.where(Department.is_active.is_(True))
        result = await self.session.execute(stmt)
        return [(row[0], int(row[1])) for row in result.all()]

    async def get_by_id(self, department_id: UUID) -> Department | None:
        result = await self.session.execute(select(Department).where(Department.id == department_id))
        return result.scalar_one_or_none()

    async def get_with_count(self, department_id: UUID) -> tuple[Department, int] | None:
        stmt = (
            select(Department, func.count(Employee.id).label("employee_count"))
            .outerjoin(Employee, Employee.department_id == Department.id)
            .where(Department.id == department_id)
            .group_by(Department.id)
        )
        result = await self.session.execute(stmt)
        row = result.first()
        if not row:
            return None
        return (row[0], int(row[1]))

    async def get_by_name_or_code(
        self,
        *,
        name: str | None = None,
        code: str | None = None,
        exclude_id: UUID | None = None,
    ) -> Department | None:
        if name:
            stmt = select(Department).where(func.lower(Department.name) == name.strip().lower())
            if exclude_id:
                stmt = stmt.where(Department.id != exclude_id)
            found = (await self.session.execute(stmt)).scalar_one_or_none()
            if found:
                return found
        if code:
            stmt = select(Department).where(func.lower(Department.code) == code.strip().lower())
            if exclude_id:
                stmt = stmt.where(Department.id != exclude_id)
            return (await self.session.execute(stmt)).scalar_one_or_none()
        return None

    async def count_all(self) -> int:
        result = await self.session.execute(select(func.count(Department.id)))
        return int(result.scalar_one())

    async def create(self, department: Department) -> Department:
        self.session.add(department)
        await self.session.flush()
        await self.session.refresh(department)
        return department

    async def delete(self, department: Department) -> None:
        await self.session.delete(department)
        await self.session.flush()

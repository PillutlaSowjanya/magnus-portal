from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.models.department import Department
from app.repositories.department_repository import DepartmentRepository
from app.schemas.department import DepartmentCreate, DepartmentRead, DepartmentUpdate


class DepartmentService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repo = DepartmentRepository(session)

    def _to_read(self, dept: Department, employee_count: int) -> DepartmentRead:
        return DepartmentRead(
            id=dept.id,
            name=dept.name,
            code=dept.code,
            description=dept.description,
            is_active=dept.is_active,
            employee_count=employee_count,
            created_at=dept.created_at,
            updated_at=dept.updated_at,
        )

    async def list_departments(self, *, include_inactive: bool = True) -> list[DepartmentRead]:
        rows = await self.repo.list_all(include_inactive=include_inactive)
        return [self._to_read(dept, count) for dept, count in rows]

    async def get_department(self, department_id: UUID) -> DepartmentRead:
        row = await self.repo.get_with_count(department_id)
        if not row:
            raise NotFoundError("Department not found.")
        return self._to_read(*row)

    async def create_department(self, payload: DepartmentCreate) -> DepartmentRead:
        conflict = await self.repo.get_by_name_or_code(name=payload.name, code=payload.code)
        if conflict:
            raise ConflictError("A department with that name or code already exists.")

        department = Department(
            name=payload.name.strip(),
            code=payload.code.strip().upper(),
            description=payload.description.strip() if payload.description else None,
            is_active=payload.is_active,
        )
        created = await self.repo.create(department)
        await self.session.commit()
        return self._to_read(created, 0)

    async def update_department(self, department_id: UUID, payload: DepartmentUpdate) -> DepartmentRead:
        department = await self.repo.get_by_id(department_id)
        if not department:
            raise NotFoundError("Department not found.")

        updates = payload.model_dump(exclude_unset=True)
        if "name" in updates or "code" in updates:
            conflict = await self.repo.get_by_name_or_code(
                name=updates.get("name"),
                code=updates.get("code"),
                exclude_id=department_id,
            )
            if conflict:
                raise ConflictError("Another department already uses that name or code.")

        for field, value in updates.items():
            if field == "code" and value is not None:
                value = value.strip().upper()
            elif field in ("name", "description") and isinstance(value, str):
                value = value.strip() or None
            setattr(department, field, value)

        await self.session.commit()
        refreshed = await self.repo.get_with_count(department_id)
        assert refreshed is not None
        return self._to_read(*refreshed)

    async def delete_department(self, department_id: UUID) -> None:
        department = await self.repo.get_by_id(department_id)
        if not department:
            raise NotFoundError("Department not found.")
        await self.repo.delete(department)
        await self.session.commit()

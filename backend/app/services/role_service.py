from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ConflictError, NotFoundError
from app.models.role import JobRole
from app.repositories.department_repository import DepartmentRepository
from app.repositories.role_repository import RoleRepository
from app.schemas.role import JobRoleCreate, JobRoleRead, JobRoleUpdate


class RoleService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repo = RoleRepository(session)
        self.departments = DepartmentRepository(session)

    def _to_read(self, role: JobRole, department_name: str | None, employee_count: int) -> JobRoleRead:
        return JobRoleRead(
            id=role.id,
            title=role.title,
            code=role.code,
            level=role.level,
            description=role.description,
            department_id=role.department_id,
            department_name=department_name,
            employee_count=employee_count,
            created_at=role.created_at,
            updated_at=role.updated_at,
        )

    async def list_roles(self, *, department_id: UUID | None = None) -> list[JobRoleRead]:
        rows = await self.repo.list_all(department_id=department_id)
        return [self._to_read(role, dept_name, count) for role, dept_name, count in rows]

    async def get_role(self, role_id: UUID) -> JobRoleRead:
        row = await self.repo.get_with_meta(role_id)
        if not row:
            raise NotFoundError("Job role not found.")
        return self._to_read(*row)

    async def create_role(self, payload: JobRoleCreate) -> JobRoleRead:
        if await self.repo.get_by_code(payload.code):
            raise ConflictError("A job role with that code already exists.")

        department_name: str | None = None
        if payload.department_id:
            dept = await self.departments.get_by_id(payload.department_id)
            if not dept:
                raise NotFoundError("Selected department does not exist.")
            department_name = dept.name

        role = JobRole(
            title=payload.title.strip(),
            code=payload.code.strip().upper(),
            level=payload.level.strip(),
            description=payload.description.strip() if payload.description else None,
            department_id=payload.department_id,
        )
        created = await self.repo.create(role)
        await self.session.commit()
        return self._to_read(created, department_name, 0)

    async def update_role(self, role_id: UUID, payload: JobRoleUpdate) -> JobRoleRead:
        role = await self.repo.get_by_id(role_id)
        if not role:
            raise NotFoundError("Job role not found.")

        updates = payload.model_dump(exclude_unset=True)
        if "code" in updates and updates["code"] is not None:
            if await self.repo.get_by_code(updates["code"], exclude_id=role_id):
                raise ConflictError("Another job role already uses that code.")
        if "department_id" in updates and updates["department_id"] is not None:
            dept = await self.departments.get_by_id(updates["department_id"])
            if not dept:
                raise NotFoundError("Selected department does not exist.")

        for field, value in updates.items():
            if field == "code" and value is not None:
                value = value.strip().upper()
            elif field in ("title", "level", "description") and isinstance(value, str):
                value = value.strip() or None
            setattr(role, field, value)

        await self.session.commit()
        refreshed = await self.repo.get_with_meta(role_id)
        assert refreshed is not None
        return self._to_read(*refreshed)

    async def delete_role(self, role_id: UUID) -> None:
        role = await self.repo.get_by_id(role_id)
        if not role:
            raise NotFoundError("Job role not found.")
        await self.repo.delete(role)
        await self.session.commit()

import math
from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError, ConflictError, NotFoundError
from app.db.base import utcnow
from app.models.employee import Employee, EmploymentStatus, EmploymentType
from app.models.user import User
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository, EmployeeRow
from app.repositories.role_repository import RoleRepository
from app.repositories.skill_repository import SkillRepository
from app.schemas.common import PaginatedResponse
from app.schemas.employee import EmployeeCreate, EmployeeRead, EmployeeUpdate
from app.services.audit_service import AuditService


def map_employee_row(row: EmployeeRow) -> EmployeeRead:
    emp, dept_name, role_title, mgr_first, mgr_last = row
    manager_name = f"{mgr_first} {mgr_last}".strip() if mgr_first or mgr_last else None
    skill_names = sorted([s.name for s in (emp.skill_items or [])])
    return EmployeeRead(
        id=emp.id,
        employee_code=emp.employee_code,
        first_name=emp.first_name,
        last_name=emp.last_name,
        full_name=f"{emp.first_name} {emp.last_name}".strip(),
        email=emp.email,
        mobile=emp.mobile,
        date_of_birth=emp.date_of_birth,
        gender=emp.gender,
        address=emp.address,
        country=emp.country,
        city=emp.city,
        status=emp.status,
        employment_type=emp.employment_type,
        hire_date=emp.hire_date,
        salary=emp.salary,
        skills=skill_names,
        notes=emp.notes,
        department_id=emp.department_id,
        department_name=dept_name,
        role_id=emp.role_id,
        role_title=role_title,
        manager_id=emp.manager_id,
        manager_name=manager_name,
        deleted_at=emp.deleted_at,
        created_at=emp.created_at,
        updated_at=emp.updated_at,
    )


class EmployeeService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repo = EmployeeRepository(session)
        self.departments = DepartmentRepository(session)
        self.roles = RoleRepository(session)
        self.skills = SkillRepository(session)
        self.audit = AuditService(session)

    async def _validate_references(
        self,
        *,
        department_id: UUID | None = None,
        role_id: UUID | None = None,
        manager_id: UUID | None = None,
        self_id: UUID | None = None,
    ) -> None:
        if department_id is not None and not await self.departments.get_by_id(department_id):
            raise NotFoundError("Selected department does not exist.")
        if role_id is not None and not await self.roles.get_by_id(role_id):
            raise NotFoundError("Selected job role does not exist.")
        if manager_id is not None:
            if self_id is not None and manager_id == self_id:
                raise AppError("An employee cannot be their own manager.")
            if not await self.repo.get_by_id(manager_id):
                raise NotFoundError("Selected manager does not exist.")

    async def _generate_employee_code(self) -> str:
        seq = await self.repo.next_code_sequence()
        while True:
            candidate = f"EMP-{seq:04d}"
            if not await self.repo.get_by_code(candidate):
                return candidate
            seq += 1

    async def list_employees(
        self,
        *,
        search: str | None = None,
        department_id: UUID | None = None,
        role_id: UUID | None = None,
        status: EmploymentStatus | None = None,
        employment_type: EmploymentType | None = None,
        country: str | None = None,
        city: str | None = None,
        skill: str | None = None,
        include_deleted: bool = False,
        sort_by: str = "created_at",
        sort_dir: Literal["asc", "desc"] = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[EmployeeRead]:
        rows, total = await self.repo.list_employees(
            search=search,
            department_id=department_id,
            role_id=role_id,
            status=status,
            employment_type=employment_type,
            country=country,
            city=city,
            skill=skill,
            include_deleted=include_deleted,
            sort_by=sort_by,
            sort_dir=sort_dir,
            page=page,
            page_size=page_size,
        )
        items = [map_employee_row(row) for row in rows]
        total_pages = max(1, math.ceil(total / page_size)) if page_size else 1
        return PaginatedResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def list_all_for_export(
        self,
        *,
        search: str | None = None,
        department_id: UUID | None = None,
        role_id: UUID | None = None,
        status: EmploymentStatus | None = None,
        employment_type: EmploymentType | None = None,
        country: str | None = None,
        city: str | None = None,
        skill: str | None = None,
    ) -> list[EmployeeRead]:
        rows, _ = await self.repo.list_employees(
            search=search,
            department_id=department_id,
            role_id=role_id,
            status=status,
            employment_type=employment_type,
            country=country,
            city=city,
            skill=skill,
            sort_by="employee_code",
            sort_dir="asc",
            page=1,
            page_size=10000,
        )
        return [map_employee_row(row) for row in rows]

    async def get_employee(self, employee_id: UUID) -> EmployeeRead:
        row = await self.repo.get_detail_by_id(employee_id)
        if not row:
            raise NotFoundError("Employee not found.")
        return map_employee_row(row)

    async def create_employee(
        self,
        payload: EmployeeCreate,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
        commit: bool = True,
    ) -> EmployeeRead:
        if await self.repo.get_by_email(payload.email):
            raise ConflictError("An employee with this email already exists.")

        employee_code = (
            payload.employee_code.strip().upper()
            if payload.employee_code
            else await self._generate_employee_code()
        )
        if await self.repo.get_by_code(employee_code):
            raise ConflictError("An employee with this employee code already exists.")

        await self._validate_references(
            department_id=payload.department_id,
            role_id=payload.role_id,
            manager_id=payload.manager_id,
        )

        skill_objs = await self.skills.get_or_create_many(payload.skills)
        employee = Employee(
            employee_code=employee_code,
            first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(),
            email=payload.email.strip().lower(),
            mobile=payload.mobile.strip(),
            date_of_birth=payload.date_of_birth,
            gender=payload.gender,
            address=payload.address.strip() if payload.address else None,
            country=payload.country.strip(),
            city=payload.city.strip(),
            status=payload.status,
            employment_type=payload.employment_type,
            hire_date=payload.hire_date,
            salary=payload.salary,
            notes=payload.notes.strip() if payload.notes else None,
            department_id=payload.department_id,
            role_id=payload.role_id,
            manager_id=payload.manager_id,
            skill_items=skill_objs,
        )
        created = await self.repo.create(employee)
        await self.audit.record(
            action="employee.created",
            entity_type="employee",
            actor=actor,
            entity_id=created.id,
            details={"employee_code": created.employee_code, "email": created.email},
            ip_address=ip_address,
        )
        if commit:
            await self.session.commit()
        return await self.get_employee(created.id)

    async def update_employee(
        self,
        employee_id: UUID,
        payload: EmployeeUpdate,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> EmployeeRead:
        employee = await self.repo.get_by_id(employee_id)
        if not employee:
            raise NotFoundError("Employee not found.")

        updates = payload.model_dump(exclude_unset=True)
        skill_names = updates.pop("skills", None)

        if "email" in updates and updates["email"] is not None:
            if await self.repo.get_by_email(updates["email"], exclude_id=employee_id):
                raise ConflictError("Another employee already uses this email.")
            updates["email"] = updates["email"].strip().lower()

        if "employee_code" in updates and updates["employee_code"] is not None:
            code = updates["employee_code"].strip().upper()
            if await self.repo.get_by_code(code, exclude_id=employee_id):
                raise ConflictError("Another employee already uses this employee code.")
            updates["employee_code"] = code

        await self._validate_references(
            department_id=updates.get("department_id"),
            role_id=updates.get("role_id"),
            manager_id=updates.get("manager_id"),
            self_id=employee_id,
        )

        for field, value in updates.items():
            if field in ("first_name", "last_name", "mobile", "country", "city") and isinstance(
                value, str
            ):
                value = value.strip()
            elif field in ("address", "notes") and isinstance(value, str):
                value = value.strip() or None
            setattr(employee, field, value)

        if skill_names is not None:
            employee.skill_items = await self.skills.get_or_create_many(skill_names)

        await self.audit.record(
            action="employee.updated",
            entity_type="employee",
            actor=actor,
            entity_id=employee.id,
            details={"fields": sorted(list(updates.keys()) + (["skills"] if skill_names is not None else []))},
            ip_address=ip_address,
        )
        await self.session.commit()
        return await self.get_employee(employee_id)

    async def delete_employee(
        self,
        employee_id: UUID,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> None:
        employee = await self.repo.get_by_id(employee_id)
        if not employee:
            raise NotFoundError("Employee not found.")
        code = employee.employee_code
        email = employee.email
        employee.deleted_at = utcnow()
        await self.audit.record(
            action="employee.soft_deleted",
            entity_type="employee",
            actor=actor,
            entity_id=employee_id,
            details={"employee_code": code, "email": email},
            ip_address=ip_address,
        )
        await self.session.commit()

    async def restore_employee(
        self,
        employee_id: UUID,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> EmployeeRead:
        employee = await self.repo.get_by_id(employee_id, include_deleted=True)
        if not employee:
            raise NotFoundError("Employee not found.")
        if employee.deleted_at is None:
            return await self.get_employee(employee_id)
        if await self.repo.get_by_email(employee.email, exclude_id=employee.id):
            raise ConflictError("Another active employee already uses this email.")
        if await self.repo.get_by_code(employee.employee_code, exclude_id=employee.id):
            raise ConflictError("Another active employee already uses this employee code.")
        employee.deleted_at = None
        await self.audit.record(
            action="employee.restored",
            entity_type="employee",
            actor=actor,
            entity_id=employee_id,
            details={"employee_code": employee.employee_code, "email": employee.email},
            ip_address=ip_address,
        )
        await self.session.commit()
        return await self.get_employee(employee_id)

from decimal import Decimal
from typing import Literal
from uuid import UUID

from sqlalchemy import Select, asc, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased, selectinload

from app.models.department import Department
from app.models.employee import Employee, EmploymentStatus, EmploymentType
from app.models.role import JobRole
from app.models.skill import Skill, employee_skills

SORT_COLUMN_MAP = {
    "employee_code": Employee.employee_code,
    "first_name": Employee.first_name,
    "last_name": Employee.last_name,
    "email": Employee.email,
    "mobile": Employee.mobile,
    "country": Employee.country,
    "city": Employee.city,
    "status": Employee.status,
    "employment_type": Employee.employment_type,
    "hire_date": Employee.hire_date,
    "salary": Employee.salary,
    "created_at": Employee.created_at,
    "department_name": Department.name,
    "role_title": JobRole.title,
}

EmployeeRow = tuple[Employee, str | None, str | None, str | None, str | None]


class EmployeeRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    def _base_select(self) -> Select[EmployeeRow]:
        manager = aliased(Employee)
        return (
            select(
                Employee,
                Department.name.label("department_name"),
                JobRole.title.label("role_title"),
                manager.first_name.label("manager_first_name"),
                manager.last_name.label("manager_last_name"),
            )
            .options(selectinload(Employee.skill_items))
            .outerjoin(Department, Department.id == Employee.department_id)
            .outerjoin(JobRole, JobRole.id == Employee.role_id)
            .outerjoin(manager, manager.id == Employee.manager_id)
        )

    def _apply_filters(
        self,
        stmt: Select,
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
    ) -> Select:
        if not include_deleted:
            stmt = stmt.where(Employee.deleted_at.is_(None))
        if search:
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(Employee.employee_code).like(term),
                    func.lower(Employee.first_name).like(term),
                    func.lower(Employee.last_name).like(term),
                    func.lower(Employee.email).like(term),
                    func.lower(Employee.mobile).like(term),
                    func.lower(Employee.city).like(term),
                    func.lower(Employee.country).like(term),
                )
            )
        if department_id:
            stmt = stmt.where(Employee.department_id == department_id)
        if role_id:
            stmt = stmt.where(Employee.role_id == role_id)
        if status:
            stmt = stmt.where(Employee.status == status)
        if employment_type:
            stmt = stmt.where(Employee.employment_type == employment_type)
        if country:
            stmt = stmt.where(func.lower(Employee.country) == country.strip().lower())
        if city:
            stmt = stmt.where(func.lower(Employee.city) == city.strip().lower())
        if skill:
            skill_sub = (
                select(employee_skills.c.employee_id)
                .join(Skill, Skill.id == employee_skills.c.skill_id)
                .where(func.lower(Skill.name) == skill.strip().lower())
            )
            stmt = stmt.where(Employee.id.in_(skill_sub))
        return stmt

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
    ) -> tuple[list[EmployeeRow], int]:
        count_stmt = self._apply_filters(
            select(func.count(Employee.id)),
            search=search,
            department_id=department_id,
            role_id=role_id,
            status=status,
            employment_type=employment_type,
            country=country,
            city=city,
            skill=skill,
            include_deleted=include_deleted,
        )
        total = int((await self.session.execute(count_stmt)).scalar_one())

        data_stmt = self._apply_filters(
            self._base_select(),
            search=search,
            department_id=department_id,
            role_id=role_id,
            status=status,
            employment_type=employment_type,
            country=country,
            city=city,
            skill=skill,
            include_deleted=include_deleted,
        )
        sort_col = SORT_COLUMN_MAP.get(sort_by, Employee.created_at)
        order_fn = asc if sort_dir == "asc" else desc
        data_stmt = (
            data_stmt.order_by(order_fn(sort_col), asc(Employee.employee_code))
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        rows = list((await self.session.execute(data_stmt)).all())
        return rows, total

    async def get_by_id(
        self, employee_id: UUID, *, include_deleted: bool = False
    ) -> Employee | None:
        stmt = (
            select(Employee)
            .options(selectinload(Employee.skill_items))
            .where(Employee.id == employee_id)
        )
        if not include_deleted:
            stmt = stmt.where(Employee.deleted_at.is_(None))
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def get_detail_by_id(
        self, employee_id: UUID, *, include_deleted: bool = False
    ) -> EmployeeRow | None:
        stmt = self._base_select().where(Employee.id == employee_id)
        if not include_deleted:
            stmt = stmt.where(Employee.deleted_at.is_(None))
        return (await self.session.execute(stmt)).first()

    async def get_by_email(self, email: str, *, exclude_id: UUID | None = None) -> Employee | None:
        stmt = select(Employee).where(
            func.lower(Employee.email) == email.strip().lower(),
            Employee.deleted_at.is_(None),
        )
        if exclude_id:
            stmt = stmt.where(Employee.id != exclude_id)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def get_by_code(self, code: str, *, exclude_id: UUID | None = None) -> Employee | None:
        stmt = select(Employee).where(
            func.lower(Employee.employee_code) == code.strip().lower(),
            Employee.deleted_at.is_(None),
        )
        if exclude_id:
            stmt = stmt.where(Employee.id != exclude_id)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def distinct_cities(self, *, search: str | None = None, limit: int = 12) -> list[str]:
        stmt = (
            select(Employee.city)
            .where(Employee.deleted_at.is_(None))
            .distinct()
            .order_by(Employee.city.asc())
            .limit(limit)
        )
        if search:
            stmt = stmt.where(func.lower(Employee.city).like(f"%{search.strip().lower()}%"))
        return [str(r[0]) for r in (await self.session.execute(stmt)).all()]

    async def distinct_countries(self, *, search: str | None = None, limit: int = 12) -> list[str]:
        stmt = (
            select(Employee.country)
            .where(Employee.deleted_at.is_(None))
            .distinct()
            .order_by(Employee.country.asc())
            .limit(limit)
        )
        if search:
            stmt = stmt.where(func.lower(Employee.country).like(f"%{search.strip().lower()}%"))
        return [str(r[0]) for r in (await self.session.execute(stmt)).all()]

    async def count_all(self, *, include_deleted: bool = False) -> int:
        stmt = select(func.count(Employee.id))
        if not include_deleted:
            stmt = stmt.where(Employee.deleted_at.is_(None))
        return int((await self.session.execute(stmt)).scalar_one())

    async def status_counts(self) -> dict[EmploymentStatus, int]:
        stmt = (
            select(Employee.status, func.count(Employee.id))
            .where(Employee.deleted_at.is_(None))
            .group_by(Employee.status)
        )
        rows = (await self.session.execute(stmt)).all()
        return {status: int(count) for status, count in rows}

    async def average_salary(self) -> Decimal:
        val = (
            await self.session.execute(
                select(func.avg(Employee.salary)).where(Employee.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if val is None:
            return Decimal("0.00")
        return Decimal(str(val)).quantize(Decimal("0.01"))

    async def department_headcounts(self) -> list[tuple[UUID | None, str, int]]:
        stmt = (
            select(
                Department.id,
                func.coalesce(Department.name, "Unassigned").label("department_name"),
                func.count(Employee.id).label("count"),
            )
            .select_from(Employee)
            .outerjoin(Department, Department.id == Employee.department_id)
            .where(Employee.deleted_at.is_(None))
            .group_by(Department.id, Department.name)
            .order_by(desc(func.count(Employee.id)))
        )
        rows = (await self.session.execute(stmt)).all()
        return [(row[0], str(row[1]), int(row[2])) for row in rows]

    async def recent_hires(self, *, limit: int = 6) -> list[EmployeeRow]:
        stmt = (
            self._base_select()
            .where(Employee.deleted_at.is_(None))
            .order_by(desc(Employee.hire_date), desc(Employee.created_at))
            .limit(limit)
        )
        return list((await self.session.execute(stmt)).all())

    async def create(self, employee: Employee) -> Employee:
        self.session.add(employee)
        await self.session.flush()
        await self.session.refresh(employee)
        return employee

    async def delete(self, employee: Employee) -> None:
        await self.session.delete(employee)
        await self.session.flush()

    async def next_code_sequence(self) -> int:
        return (await self.count_all(include_deleted=True)) + 1

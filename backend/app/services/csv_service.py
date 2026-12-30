import csv
import io
from datetime import date
from decimal import Decimal

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.models.employee import EmploymentStatus, EmploymentType, Gender
from app.models.user import User
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.role_repository import RoleRepository
from app.schemas.csv_nlp import CSVImportReport, CSVImportRowError
from app.schemas.employee import EmployeeCreate, EmployeeRead
from app.services.audit_service import AuditService
from app.services.employee_service import EmployeeService

CSV_HEADERS = [
    "Employee Code",
    "First Name",
    "Last Name",
    "Email",
    "Mobile",
    "Department",
    "Role",
    "Status",
    "Employment Type",
    "Gender",
    "Country",
    "City",
    "Hire Date",
    "Salary",
    "Skills",
]


class CSVService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.employees = EmployeeService(session)
        self.emp_repo = EmployeeRepository(session)
        self.dept_repo = DepartmentRepository(session)
        self.role_repo = RoleRepository(session)
        self.audit = AuditService(session)

    def build_export_csv(self, rows: list[EmployeeRead]) -> str:
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(CSV_HEADERS)
        for emp in rows:
            writer.writerow(
                [
                    emp.employee_code,
                    emp.first_name,
                    emp.last_name,
                    emp.email,
                    emp.mobile,
                    emp.department_name or "",
                    emp.role_title or "",
                    emp.status.value,
                    emp.employment_type.value,
                    emp.gender.value,
                    emp.country,
                    emp.city,
                    emp.hire_date.isoformat(),
                    str(emp.salary),
                    ", ".join(emp.skills),
                ]
            )
        return buffer.getvalue()

    async def import_employees_csv(
        self,
        raw_bytes: bytes,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> CSVImportReport:
        try:
            text = raw_bytes.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise AppError("CSV file must be UTF-8 encoded.") from exc

        reader = csv.DictReader(io.StringIO(text))
        if not reader.fieldnames:
            raise AppError("CSV file is empty or missing headers.")

        # Build lowercase lookup maps for departments & roles
        depts = await self.dept_repo.list_all()
        dept_lookup = {d.name.lower(): d.id for d, _ in depts}
        dept_lookup.update({d.code.lower(): d.id for d, _ in depts})

        roles = await self.role_repo.list_all()
        role_lookup = {r.title.lower(): r.id for r, _, _ in roles}
        role_lookup.update({r.code.lower(): r.id for r, _, _ in roles})

        total_rows = 0
        imported_count = 0
        errors: list[CSVImportRowError] = []

        for idx, raw_row in enumerate(reader, start=2):
            total_rows += 1
            row = {k.strip().lower().replace(" ", "_"): (v.strip() if v else "") for k, v in raw_row.items() if k}

            email = row.get("email") or None
            if not email:
                errors.append(CSVImportRowError(row_number=idx, error="Missing required email."))
                continue

            if await self.emp_repo.get_by_email(email):
                errors.append(
                    CSVImportRowError(
                        row_number=idx, email=email, error="Employee email already exists."
                    )
                )
                continue

            try:
                status_val = row.get("status", "active").lower().replace(" ", "_") or "active"
                type_val = (
                    row.get("employment_type", "full_time").lower().replace(" ", "_") or "full_time"
                )
                gender_val = (
                    row.get("gender", "prefer_not_to_say").lower().replace(" ", "_")
                    or "prefer_not_to_say"
                )
                hire_date_str = row.get("hire_date") or date.today().isoformat()
                salary_val = Decimal(row.get("salary") or "0.00")

                dept_key = row.get("department", "").lower()
                role_key = row.get("role", "").lower()
                skills_raw = row.get("skills", "")

                payload = EmployeeCreate(
                    employee_code=row.get("employee_code") or None,
                    first_name=row.get("first_name", ""),
                    last_name=row.get("last_name", ""),
                    email=email,
                    mobile=row.get("mobile", ""),
                    country=row.get("country", ""),
                    city=row.get("city", ""),
                    status=EmploymentStatus(status_val),
                    employment_type=EmploymentType(type_val),
                    gender=Gender(gender_val),
                    hire_date=date.fromisoformat(hire_date_str),
                    salary=salary_val,
                    skills=[s.strip() for s in skills_raw.split(",") if s.strip()],
                    department_id=dept_lookup.get(dept_key) if dept_key else None,
                    role_id=role_lookup.get(role_key) if role_key else None,
                )
                await self.employees.create_employee(
                    payload, actor=actor, ip_address=ip_address, commit=False
                )
                imported_count += 1
            except (ValidationError, ValueError, AppError) as exc:
                msg = str(exc)
                if isinstance(exc, ValidationError):
                    msg = "; ".join(err.get("msg", "Invalid field") for err in exc.errors())
                elif isinstance(exc, AppError):
                    msg = exc.message
                errors.append(CSVImportRowError(row_number=idx, email=email, error=msg))

        await self.audit.record(
            action="employee.csv_imported",
            entity_type="employee",
            actor=actor,
            details={
                "total_rows": total_rows,
                "imported": imported_count,
                "skipped": len(errors),
            },
            ip_address=ip_address,
        )
        await self.session.commit()
        return CSVImportReport(
            total_rows=total_rows,
            imported_count=imported_count,
            skipped_count=len(errors),
            errors=errors,
        )

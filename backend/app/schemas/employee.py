from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models.employee import EmploymentStatus, EmploymentType, Gender
from app.schemas.common import ORMModel


class EmployeeBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    mobile: str = Field(min_length=7, max_length=32)
    date_of_birth: date | None = None
    gender: Gender = Gender.PREFER_NOT_TO_SAY
    address: str | None = Field(default=None, max_length=1000)
    country: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=100)
    status: EmploymentStatus = EmploymentStatus.ACTIVE
    employment_type: EmploymentType = EmploymentType.FULL_TIME
    hire_date: date
    salary: Decimal = Field(default=Decimal("0.00"), ge=0, max_digits=12, decimal_places=2)
    skills: list[str] = Field(default_factory=list)
    notes: str | None = Field(default=None, max_length=2000)
    department_id: UUID | None = None
    role_id: UUID | None = None
    manager_id: UUID | None = None

    @field_validator("skills", mode="before")
    @classmethod
    def normalize_skills(cls, value: list[str] | str | None) -> list[str]:
        if value is None:
            return []
        if isinstance(value, str):
            items = [item.strip() for item in value.split(",")]
        else:
            items = [str(item).strip() for item in value]
        seen: set[str] = set()
        normalized: list[str] = []
        for item in items:
            if item and item.lower() not in seen:
                seen.add(item.lower())
                normalized.append(item)
        return normalized


class EmployeeCreate(EmployeeBase):
    employee_code: str | None = Field(default=None, min_length=2, max_length=32)


class EmployeeUpdate(BaseModel):
    employee_code: str | None = Field(default=None, min_length=2, max_length=32)
    first_name: str | None = Field(default=None, min_length=1, max_length=100)
    last_name: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    mobile: str | None = Field(default=None, min_length=7, max_length=32)
    date_of_birth: date | None = None
    gender: Gender | None = None
    address: str | None = Field(default=None, max_length=1000)
    country: str | None = Field(default=None, min_length=2, max_length=100)
    city: str | None = Field(default=None, min_length=2, max_length=100)
    status: EmploymentStatus | None = None
    employment_type: EmploymentType | None = None
    hire_date: date | None = None
    salary: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    skills: list[str] | None = None
    notes: str | None = Field(default=None, max_length=2000)
    department_id: UUID | None = None
    role_id: UUID | None = None
    manager_id: UUID | None = None

    @field_validator("skills", mode="before")
    @classmethod
    def normalize_skills(cls, value: list[str] | str | None) -> list[str] | None:
        if value is None:
            return None
        if isinstance(value, str):
            items = [item.strip() for item in value.split(",")]
        else:
            items = [str(item).strip() for item in value]
        seen: set[str] = set()
        normalized: list[str] = []
        for item in items:
            if item and item.lower() not in seen:
                seen.add(item.lower())
                normalized.append(item)
        return normalized


class EmployeeRead(ORMModel):
    id: UUID
    employee_code: str
    first_name: str
    last_name: str
    full_name: str
    email: EmailStr
    mobile: str
    date_of_birth: date | None
    gender: Gender
    address: str | None
    country: str
    city: str
    status: EmploymentStatus
    employment_type: EmploymentType
    hire_date: date
    salary: Decimal
    skills: list[str]
    notes: str | None
    department_id: UUID | None
    department_name: str | None = None
    role_id: UUID | None
    role_title: str | None = None
    manager_id: UUID | None
    manager_name: str | None = None
    deleted_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class DepartmentHeadcount(BaseModel):
    department_id: UUID | None
    department_name: str
    count: int


class StatusBreakdown(BaseModel):
    status: EmploymentStatus
    count: int


class DashboardSummary(BaseModel):
    total_employees: int
    active_employees: int
    onboarding_employees: int
    on_leave_employees: int
    inactive_employees: int
    total_departments: int
    total_roles: int
    average_salary: Decimal
    department_headcount: list[DepartmentHeadcount]
    status_breakdown: list[StatusBreakdown]
    recent_hires: list[EmployeeRead]

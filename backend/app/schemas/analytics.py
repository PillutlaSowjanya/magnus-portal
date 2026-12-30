from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel

from app.models.employee import EmploymentStatus
from app.schemas.employee import DepartmentHeadcount, EmployeeRead, StatusBreakdown


class SkillDistributionItem(BaseModel):
    skill: str
    category: str
    count: int


class AuditLogRead(BaseModel):
    id: UUID
    actor_email: str
    action: str
    entity_type: str
    entity_id: str | None
    details: dict
    ip_address: str | None
    created_at: datetime


class AnalyticsSummary(BaseModel):
    total_employees: int
    active_employees: int
    onboarding_employees: int
    on_leave_employees: int
    inactive_employees: int
    total_departments: int
    total_roles: int
    total_skills: int
    average_salary: Decimal
    department_headcount: list[DepartmentHeadcount]
    status_breakdown: list[StatusBreakdown]
    top_skills: list[SkillDistributionItem]
    recent_hires: list[EmployeeRead]
    recent_activity: list[AuditLogRead]


class CountryBreakdown(BaseModel):
    country: str
    count: int


class StatusMetric(BaseModel):
    status: EmploymentStatus
    count: int

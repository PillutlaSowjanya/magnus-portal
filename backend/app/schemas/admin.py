from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.user import UserRole


class AdminUserUpdate(BaseModel):
    role: UserRole | None = None
    is_active: bool | None = None
    full_name: str | None = Field(default=None, min_length=2, max_length=150)


class SystemStatsRead(BaseModel):
    total_users: int
    active_users: int
    admin_users: int
    hr_users: int
    total_employees: int
    total_departments: int
    total_roles: int
    total_skills: int
    total_audit_logs: int
    total_uploaded_files: int
    total_storage_bytes: int
    active_refresh_tokens: int
    last_audit_at: datetime | None

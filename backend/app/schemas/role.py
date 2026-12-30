from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class JobRoleBase(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    code: str = Field(min_length=2, max_length=24)
    level: str = Field(default="Mid", min_length=2, max_length=40)
    description: str | None = Field(default=None, max_length=1000)
    department_id: UUID | None = None


class JobRoleCreate(JobRoleBase):
    pass


class JobRoleUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=120)
    code: str | None = Field(default=None, min_length=2, max_length=24)
    level: str | None = Field(default=None, min_length=2, max_length=40)
    description: str | None = Field(default=None, max_length=1000)
    department_id: UUID | None = None


class JobRoleRead(ORMModel):
    id: UUID
    title: str
    code: str
    level: str
    description: str | None
    department_id: UUID | None
    department_name: str | None = None
    employee_count: int = 0
    created_at: datetime
    updated_at: datetime

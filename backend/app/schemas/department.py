from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class DepartmentBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    code: str = Field(min_length=2, max_length=24)
    description: str | None = Field(default=None, max_length=1000)
    is_active: bool = True


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    code: str | None = Field(default=None, min_length=2, max_length=24)
    description: str | None = Field(default=None, max_length=1000)
    is_active: bool | None = None


class DepartmentRead(ORMModel):
    id: UUID
    name: str
    code: str
    description: str | None
    is_active: bool
    employee_count: int = 0
    created_at: datetime
    updated_at: datetime

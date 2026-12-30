from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class SkillRead(BaseModel):
    id: UUID
    name: str
    category: str
    employee_count: int = 0
    created_at: datetime | None = None

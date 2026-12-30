from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel

from app.models.subscription import SubscriptionStatus
from app.schemas.common import ORMModel


class SubscriptionPlanRead(ORMModel):
    id: UUID
    code: str
    name: str
    description: str
    monthly_price: Decimal
    max_employees: int
    csv_import_enabled: bool
    nlp_search_enabled: bool
    features: list[str]


class UserSubscriptionRead(BaseModel):
    status: SubscriptionStatus
    started_at: datetime
    expires_at: datetime | None
    plan: SubscriptionPlanRead
    current_employee_count: int
    remaining_employee_seats: int


class ChangePlanRequest(BaseModel):
    plan_code: str

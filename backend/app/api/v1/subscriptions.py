from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.subscription import ChangePlanRequest, SubscriptionPlanRead, UserSubscriptionRead
from app.services.subscription_service import SubscriptionService

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])


@router.get("/plans", response_model=list[SubscriptionPlanRead])
async def list_plans(
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[SubscriptionPlanRead]:
    return await SubscriptionService(session).list_plans()


@router.get("/current", response_model=UserSubscriptionRead)
async def get_current_subscription(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> UserSubscriptionRead:
    return await SubscriptionService(session).get_current(current_user)


@router.post("/change", response_model=UserSubscriptionRead)
async def change_subscription_plan(
    payload: ChangePlanRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> UserSubscriptionRead:
    return await SubscriptionService(session).change_plan(
        current_user, payload.plan_code, ip_address=get_client_ip(request)
    )

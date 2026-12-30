from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.subscription import SubscriptionPlan, UserSubscription


class SubscriptionRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_plans(self) -> list[SubscriptionPlan]:
        stmt = select(SubscriptionPlan).order_by(SubscriptionPlan.monthly_price.asc())
        return list((await self.session.execute(stmt)).scalars().all())

    async def get_plan_by_code(self, code: str) -> SubscriptionPlan | None:
        stmt = select(SubscriptionPlan).where(SubscriptionPlan.code == code.strip().lower())
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def get_user_subscription(self, user_id: UUID) -> UserSubscription | None:
        stmt = select(UserSubscription).where(UserSubscription.user_id == user_id)
        return (await self.session.execute(stmt)).scalar_one_or_none()

    async def create_user_subscription(self, sub: UserSubscription) -> UserSubscription:
        self.session.add(sub)
        await self.session.flush()
        await self.session.refresh(sub)
        return sub

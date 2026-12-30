from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.models.subscription import SubscriptionStatus, UserSubscription
from app.models.user import User
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.subscription_repository import SubscriptionRepository
from app.schemas.subscription import SubscriptionPlanRead, UserSubscriptionRead
from app.services.audit_service import AuditService


class SubscriptionService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.repo = SubscriptionRepository(session)
        self.employees = EmployeeRepository(session)
        self.audit = AuditService(session)

    async def list_plans(self) -> list[SubscriptionPlanRead]:
        plans = await self.repo.list_plans()
        return [SubscriptionPlanRead.model_validate(p) for p in plans]

    async def get_current(self, user: User) -> UserSubscriptionRead:
        sub = await self.repo.get_user_subscription(user.id)
        if not sub:
            free_plan = await self.repo.get_plan_by_code("free")
            if not free_plan:
                raise NotFoundError("Default subscription plan is not configured.")
            sub = await self.repo.create_user_subscription(
                UserSubscription(
                    user_id=user.id,
                    plan_id=free_plan.id,
                    status=SubscriptionStatus.ACTIVE,
                )
            )
            await self.session.commit()
            sub = await self.repo.get_user_subscription(user.id)
            assert sub is not None

        emp_count = await self.employees.count_all()
        remaining = max(0, sub.plan.max_employees - emp_count)
        return UserSubscriptionRead(
            status=sub.status,
            started_at=sub.started_at,
            expires_at=sub.expires_at,
            plan=SubscriptionPlanRead.model_validate(sub.plan),
            current_employee_count=emp_count,
            remaining_employee_seats=remaining,
        )

    async def change_plan(
        self,
        user: User,
        plan_code: str,
        *,
        ip_address: str | None = None,
    ) -> UserSubscriptionRead:
        target = await self.repo.get_plan_by_code(plan_code)
        if not target:
            raise NotFoundError(f"Subscription plan '{plan_code}' not found.")

        sub = await self.repo.get_user_subscription(user.id)
        now = datetime.now(timezone.utc)
        if not sub:
            sub = await self.repo.create_user_subscription(
                UserSubscription(
                    user_id=user.id,
                    plan_id=target.id,
                    status=SubscriptionStatus.ACTIVE,
                    started_at=now,
                )
            )
        else:
            sub.plan_id = target.id
            sub.plan = target
            sub.status = SubscriptionStatus.ACTIVE
            sub.started_at = now
            await self.session.flush()

        await self.audit.record(
            action="subscription.changed",
            entity_type="subscription",
            actor=user,
            entity_id=target.code,
            details={"plan_code": target.code, "plan_name": target.name},
            ip_address=ip_address,
        )
        await self.session.commit()
        return await self.get_current(user)

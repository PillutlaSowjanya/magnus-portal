from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User, UserRole


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_by_id(self, user_id: UUID) -> User | None:
        result = await self.session.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        normalized = email.strip().lower()
        result = await self.session.execute(select(User).where(func.lower(User.email) == normalized))
        return result.scalar_one_or_none()

    async def list_all(self, *, search: str | None = None) -> list[User]:
        stmt = select(User).order_by(User.created_at.desc())
        if search:
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                func.lower(User.email).like(term) | func.lower(User.full_name).like(term)
            )
        return list((await self.session.execute(stmt)).scalars().all())

    async def count_stats(self) -> tuple[int, int, int, int]:
        total = int((await self.session.execute(select(func.count(User.id)))).scalar_one())
        active = int(
            (
                await self.session.execute(
                    select(func.count(User.id)).where(User.is_active.is_(True))
                )
            ).scalar_one()
        )
        admins = int(
            (
                await self.session.execute(
                    select(func.count(User.id)).where(User.role == UserRole.ADMIN)
                )
            ).scalar_one()
        )
        hrs = int(
            (
                await self.session.execute(
                    select(func.count(User.id)).where(User.role == UserRole.HR)
                )
            ).scalar_one()
        )
        return total, active, admins, hrs

    async def create(self, user: User) -> User:
        self.session.add(user)
        await self.session.flush()
        await self.session.refresh(user)
        return user

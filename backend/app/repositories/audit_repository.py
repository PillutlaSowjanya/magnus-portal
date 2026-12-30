from datetime import datetime

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit_log import AuditLog


class AuditRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def create(self, entry: AuditLog) -> AuditLog:
        self.session.add(entry)
        await self.session.flush()
        return entry

    async def list_logs(
        self,
        *,
        action: str | None = None,
        entity_type: str | None = None,
        search: str | None = None,
        page: int = 1,
        page_size: int = 30,
    ) -> tuple[list[AuditLog], int]:
        count_stmt = select(func.count(AuditLog.id))
        stmt = select(AuditLog).order_by(desc(AuditLog.created_at))
        if action:
            count_stmt = count_stmt.where(AuditLog.action == action)
            stmt = stmt.where(AuditLog.action == action)
        if entity_type:
            count_stmt = count_stmt.where(AuditLog.entity_type == entity_type)
            stmt = stmt.where(AuditLog.entity_type == entity_type)
        if search:
            term = f"%{search.strip().lower()}%"
            cond = (
                func.lower(AuditLog.actor_email).like(term)
                | func.lower(AuditLog.action).like(term)
                | func.lower(AuditLog.entity_type).like(term)
            )
            count_stmt = count_stmt.where(cond)
            stmt = stmt.where(cond)

        total = int((await self.session.execute(count_stmt)).scalar_one())
        items = list(
            (await self.session.execute(stmt.offset((page - 1) * page_size).limit(page_size)))
            .scalars()
            .all()
        )
        return items, total

    async def count_and_latest(self) -> tuple[int, datetime | None]:
        total = int((await self.session.execute(select(func.count(AuditLog.id)))).scalar_one())
        latest = (
            await self.session.execute(select(func.max(AuditLog.created_at)))
        ).scalar_one_or_none()
        return total, latest

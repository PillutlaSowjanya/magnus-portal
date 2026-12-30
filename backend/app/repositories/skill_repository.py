from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.skill import Skill, employee_skills


class SkillRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_or_create_many(self, names: list[str]) -> list[Skill]:
        results: list[Skill] = []
        seen: set[str] = set()
        for raw in names:
            name = raw.strip()
            key = name.lower()
            if not name or key in seen:
                continue
            seen.add(key)
            existing = (
                await self.session.execute(select(Skill).where(func.lower(Skill.name) == key))
            ).scalar_one_or_none()
            if not existing:
                existing = Skill(name=name, category="General")
                self.session.add(existing)
                await self.session.flush()
            results.append(existing)
        return results

    async def list_with_counts(self, *, search: str | None = None, limit: int = 100) -> list[tuple[Skill, int]]:
        stmt = (
            select(Skill, func.count(employee_skills.c.employee_id).label("cnt"))
            .outerjoin(employee_skills, employee_skills.c.skill_id == Skill.id)
            .group_by(Skill.id)
            .order_by(desc("cnt"), Skill.name.asc())
            .limit(limit)
        )
        if search:
            stmt = stmt.where(func.lower(Skill.name).like(f"%{search.strip().lower()}%"))
        rows = (await self.session.execute(stmt)).all()
        return [(row[0], int(row[1])) for row in rows]

    async def distribution(self, *, limit: int = 12) -> list[tuple[str, str, int]]:
        stmt = (
            select(
                Skill.name,
                Skill.category,
                func.count(employee_skills.c.employee_id).label("cnt"),
            )
            .join(employee_skills, employee_skills.c.skill_id == Skill.id)
            .group_by(Skill.id, Skill.name, Skill.category)
            .order_by(desc("cnt"), Skill.name.asc())
            .limit(limit)
        )
        rows = (await self.session.execute(stmt)).all()
        return [(str(r[0]), str(r[1]), int(r[2])) for r in rows]

    async def count_all(self) -> int:
        return int((await self.session.execute(select(func.count(Skill.id)))).scalar_one())

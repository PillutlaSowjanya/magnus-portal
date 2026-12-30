from uuid import UUID

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.uploaded_file import UploadedFile


class UploadRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def list_all(self) -> list[UploadedFile]:
        stmt = select(UploadedFile).order_by(desc(UploadedFile.created_at))
        return list((await self.session.execute(stmt)).scalars().all())

    async def get_by_id(self, file_id: UUID) -> UploadedFile | None:
        result = await self.session.execute(select(UploadedFile).where(UploadedFile.id == file_id))
        return result.scalar_one_or_none()

    async def create(self, entry: UploadedFile) -> UploadedFile:
        self.session.add(entry)
        await self.session.flush()
        await self.session.refresh(entry)
        return entry

    async def delete(self, entry: UploadedFile) -> None:
        await self.session.delete(entry)
        await self.session.flush()

    async def stats(self) -> tuple[int, int]:
        count = int((await self.session.execute(select(func.count(UploadedFile.id)))).scalar_one())
        total_bytes = int(
            (
                await self.session.execute(
                    select(func.coalesce(func.sum(UploadedFile.size_bytes), 0))
                )
            ).scalar_one()
        )
        return count, total_bytes

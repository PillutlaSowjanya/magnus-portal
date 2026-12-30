from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings, normalize_database_url

settings = get_settings()


def build_engine(database_url: str, *, echo: bool = False) -> AsyncEngine:
    normalized_url, connect_args = normalize_database_url(database_url)
    engine_kwargs: dict[str, object] = {"echo": echo, "future": True}
    if not normalized_url.startswith("sqlite"):
        engine_kwargs["pool_pre_ping"] = True
        engine_kwargs["pool_size"] = 10
        engine_kwargs["max_overflow"] = 20
    return create_async_engine(normalized_url, connect_args=connect_args, **engine_kwargs)


engine: AsyncEngine = build_engine(settings.database_url, echo=settings.debug)
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise

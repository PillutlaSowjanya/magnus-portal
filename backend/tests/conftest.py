from collections.abc import AsyncGenerator
from decimal import Decimal
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limiter
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import create_app
from app.models import Department, JobRole, SubscriptionPlan, User, UserRole


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    return Settings(
        environment="test",
        debug=False,
        database_url="sqlite+aiosqlite:///:memory:",
        secret_key="test-secret-key-at-least-32-bytes-long-1234",
        cookie_secure=False,
        cookie_samesite="lax",
        rate_limit_enabled=False,
        upload_dir=str(upload_dir),
    )


@pytest.fixture
async def db_session(test_settings: Settings) -> AsyncGenerator[AsyncSession, None]:
    rate_limiter.reset()
    engine = create_async_engine(
        test_settings.database_url,
        connect_args={"check_same_thread": False},
    )
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_maker = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with session_maker() as session:
        # Seed baseline subscription plans
        session.add_all(
            [
                SubscriptionPlan(
                    code="free",
                    name="Starter Free",
                    description="Free tier",
                    monthly_price=Decimal("0.00"),
                    max_employees=50,
                    csv_import_enabled=False,
                    nlp_search_enabled=False,
                    features=["Up to 50 employees"],
                ),
                SubscriptionPlan(
                    code="pro",
                    name="Growth Pro",
                    description="Pro tier",
                    monthly_price=Decimal("49.00"),
                    max_employees=500,
                    csv_import_enabled=True,
                    nlp_search_enabled=True,
                    features=["CSV Import", "NLP Search"],
                ),
            ]
        )
        await session.commit()
        yield session

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture
async def client(
    db_session: AsyncSession,
    test_settings: Settings,
) -> AsyncGenerator[AsyncClient, None]:
    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as ac:
        yield ac


@pytest.fixture
async def admin_user(db_session: AsyncSession) -> User:
    user = User(
        email="admin@example.com",
        full_name="Test Admin",
        hashed_password=hash_password("Admin@12345"),
        role=UserRole.ADMIN,
        is_active=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
async def hr_user(db_session: AsyncSession) -> User:
    user = User(
        email="hr@example.com",
        full_name="Test HR",
        hashed_password=hash_password("HrManager@12345"),
        role=UserRole.HR,
        is_active=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
async def employee_user(db_session: AsyncSession) -> User:
    user = User(
        email="member@example.com",
        full_name="Regular Employee",
        hashed_password=hash_password("Member@12345"),
        role=UserRole.EMPLOYEE,
        is_active=True,
    )
    db_session.add(user)
    await db_session.commit()
    await db_session.refresh(user)
    return user


@pytest.fixture
async def sample_org(db_session: AsyncSession) -> tuple[Department, JobRole]:
    dept = Department(name="Engineering", code="ENG", description="Software Engineering")
    db_session.add(dept)
    await db_session.flush()
    role = JobRole(title="Software Engineer", code="ENG-SWE", level="Mid", department_id=dept.id)
    db_session.add(role)
    await db_session.commit()
    await db_session.refresh(dept)
    await db_session.refresh(role)
    return dept, role


async def login_as(client: AsyncClient, email: str, password: str) -> dict:
    resp = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()

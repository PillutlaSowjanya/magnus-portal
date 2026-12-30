from app.core.config import Settings, normalize_database_url


def test_normalize_cloud_database_urls() -> None:
    url, args = normalize_database_url(
        "postgres://user:p%40ss@ep-test.neon.tech/neondb?sslmode=require&channel_binding=require"
    )
    assert url == "postgresql+asyncpg://user:p%40ss@ep-test.neon.tech/neondb"
    assert args == {"ssl": "require"}

    url2, args2 = normalize_database_url("postgresql://u:p@localhost:5432/db?sslmode=disable")
    assert url2 == "postgresql+asyncpg://u:p@localhost:5432/db"
    assert args2 == {"ssl": False}


def test_production_defaults_cookie_secure_true() -> None:
    prod = Settings(environment="production", cookie_secure=None)
    assert prod.cookie_secure is True

    dev = Settings(environment="development", cookie_secure=None)
    assert dev.cookie_secure is False

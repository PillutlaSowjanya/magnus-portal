from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(raw_url: str) -> tuple[str, dict[str, object]]:
    """Normalize cloud Postgres URLs for SQLAlchemy asyncpg and extract SSL args.

    Handles:
    - postgres://... -> postgresql+asyncpg://...
    - postgresql://... -> postgresql+asyncpg://...
    - ?sslmode=require|prefer|verify-full|verify-ca -> connect_args={'ssl': 'require'}
    """
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = "postgresql+asyncpg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+asyncpg://" + url[len("postgresql://") :]

    connect_args: dict[str, object] = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        return url, connect_args

    parts = urlsplit(url)
    query_pairs = parse_qsl(parts.query, keep_blank_values=True)
    filtered_pairs: list[tuple[str, str]] = []
    for key, val in query_pairs:
        lower_key = key.lower()
        if lower_key == "sslmode":
            if val.lower() in {"require", "verify-ca", "verify-full"}:
                connect_args["ssl"] = "require"
            elif val.lower() == "disable":
                connect_args["ssl"] = False
        elif lower_key == "channel_binding":
            # asyncpg does not accept libpq's channel_binding query parameter
            continue
        else:
            filtered_pairs.append((key, val))

    normalized = urlunsplit(
        (parts.scheme, parts.netloc, parts.path, urlencode(filtered_pairs), parts.fragment)
    )
    return normalized, connect_args


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Magnus Employee Portal"
    environment: Literal["development", "staging", "production", "test"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    run_seed: bool = False

    database_url: str = "postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/magnus_portal"
    test_database_url: str = "sqlite+aiosqlite:///:memory:"

    secret_key: str = "dev-only-insecure-secret-change-in-production-32bytes"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    reset_token_expire_minutes: int = 30

    access_cookie_name: str = "magnus_access_token"
    refresh_cookie_name: str = "magnus_refresh_token"
    cookie_secure: bool | None = None
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"

    rate_limit_enabled: bool = True
    rate_limit_auth_per_minute: int = 30
    max_upload_size_bytes: int = 5 * 1024 * 1024
    upload_dir: str = str(Path(__file__).resolve().parent.parent / "uploads")

    storage_backend: Literal["local", "r2"] = "local"
    r2_endpoint_url: str | None = None
    r2_access_key_id: str | None = None
    r2_secret_access_key: str | None = None
    r2_bucket: str | None = None

    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    seed_admin_email: str = "admin@magnusportal.com"
    seed_admin_password: str = "Admin@12345"
    seed_hr_email: str = "hr@magnusportal.com"
    seed_hr_password: str = "HrManager@12345"
    seed_user_email: str = "employee@magnusportal.com"
    seed_user_password: str = "Employee@12345"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            value = value.strip()
            if value.startswith("["):
                import json

                return list(json.loads(value))
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def finalize_security_defaults(self) -> "Settings":
        if self.cookie_secure is None:
            self.cookie_secure = self.environment == "production"
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()

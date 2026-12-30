import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

import jwt
from fastapi import Response
from pwdlib import PasswordHash

from app.core.config import Settings, get_settings

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return password_hasher.verify(plain_password, hashed_password)


def generate_opaque_token() -> str:
    return secrets.token_urlsafe(48)


def hash_opaque_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(
    *,
    subject: str | UUID,
    role: str,
    expires_delta: timedelta | None = None,
    settings: Settings | None = None,
) -> tuple[str, datetime]:
    cfg = settings or get_settings()
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(minutes=cfg.access_token_expire_minutes))
    payload: dict[str, Any] = {
        "sub": str(subject),
        "role": role,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    token = jwt.encode(payload, cfg.secret_key, algorithm=cfg.jwt_algorithm)
    return token, expire


def decode_access_token(token: str, settings: Settings | None = None) -> dict[str, Any]:
    cfg = settings or get_settings()
    payload = jwt.decode(token, cfg.secret_key, algorithms=[cfg.jwt_algorithm])
    return payload


def set_auth_cookies(
    response: Response,
    *,
    access_token: str,
    refresh_token: str | None = None,
    settings: Settings | None = None,
) -> None:
    cfg = settings or get_settings()
    response.set_cookie(
        key=cfg.access_cookie_name,
        value=access_token,
        httponly=True,
        secure=cfg.cookie_secure,
        samesite=cfg.cookie_samesite,
        max_age=cfg.access_token_expire_minutes * 60,
        path="/",
    )
    if refresh_token:
        response.set_cookie(
            key=cfg.refresh_cookie_name,
            value=refresh_token,
            httponly=True,
            secure=cfg.cookie_secure,
            samesite=cfg.cookie_samesite,
            max_age=cfg.refresh_token_expire_days * 24 * 60 * 60,
            path="/api/v1/auth",
        )


def clear_auth_cookies(response: Response, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.delete_cookie(
        key=cfg.access_cookie_name,
        httponly=True,
        secure=cfg.cookie_secure,
        samesite=cfg.cookie_samesite,
        path="/",
    )
    response.delete_cookie(
        key=cfg.refresh_cookie_name,
        httponly=True,
        secure=cfg.cookie_secure,
        samesite=cfg.cookie_samesite,
        path="/api/v1/auth",
    )

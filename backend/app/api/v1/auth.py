from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, get_current_user, get_optional_user
from app.core.config import Settings, get_settings
from app.core.rate_limit import limit_auth_requests
from app.core.security import clear_auth_cookies, set_auth_cookies
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserRead,
)
from app.schemas.common import MessageResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(limit_auth_requests)],
)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    result = await AuthService(session, settings).register(
        payload,
        user_agent=request.headers.get("User-Agent"),
        ip_address=get_client_ip(request),
    )
    set_auth_cookies(
        response,
        access_token=result.access_token,
        refresh_token=result.refresh_token,
        settings=settings,
    )
    return result


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(limit_auth_requests)],
)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    result = await AuthService(session, settings).login(
        payload,
        user_agent=request.headers.get("User-Agent"),
        ip_address=get_client_ip(request),
    )
    set_auth_cookies(
        response,
        access_token=result.access_token,
        refresh_token=result.refresh_token,
        settings=settings,
    )
    return result


@router.post(
    "/admin/login",
    response_model=TokenResponse,
    dependencies=[Depends(limit_auth_requests)],
)
async def admin_login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    result = await AuthService(session, settings).login(
        payload,
        admin_only=True,
        user_agent=request.headers.get("User-Agent"),
        ip_address=get_client_ip(request),
    )
    set_auth_cookies(
        response,
        access_token=result.access_token,
        refresh_token=result.refresh_token,
        settings=settings,
    )
    return result


@router.post("/refresh", response_model=TokenResponse)
async def refresh_session(
    request: Request,
    response: Response,
    payload: RefreshRequest | None = None,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> TokenResponse:
    raw_refresh = (
        payload.refresh_token
        if payload and payload.refresh_token
        else request.cookies.get(settings.refresh_cookie_name)
    )
    result = await AuthService(session, settings).refresh(
        raw_refresh,
        user_agent=request.headers.get("User-Agent"),
    )
    set_auth_cookies(
        response,
        access_token=result.access_token,
        refresh_token=result.refresh_token,
        settings=settings,
    )
    return result


@router.post("/logout", response_model=MessageResponse)
async def logout(
    request: Request,
    response: Response,
    current_user: User | None = Depends(get_optional_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    raw_refresh = request.cookies.get(settings.refresh_cookie_name)
    await AuthService(session, settings).logout(
        raw_refresh,
        actor=current_user,
        ip_address=get_client_ip(request),
    )
    clear_auth_cookies(response, settings=settings)
    return MessageResponse(message="Signed out successfully.")


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    dependencies=[Depends(limit_auth_requests)],
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ForgotPasswordResponse:
    return await AuthService(session, settings).forgot_password(
        payload, ip_address=get_client_ip(request)
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    dependencies=[Depends(limit_auth_requests)],
)
async def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    await AuthService(session, settings).reset_password(
        payload, ip_address=get_client_ip(request)
    )
    return MessageResponse(message="Password has been reset successfully.")


@router.get("/me", response_model=UserRead)
async def read_current_user(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)

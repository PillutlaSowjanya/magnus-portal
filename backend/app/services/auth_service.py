from datetime import datetime, timedelta, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    verify_password,
)
from app.models.subscription import SubscriptionStatus, UserSubscription
from app.models.token import PasswordResetToken, RefreshToken
from app.models.user import User, UserRole
from app.repositories.subscription_repository import SubscriptionRepository
from app.repositories.token_repository import TokenRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import (
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserRead,
)
from app.services.audit_service import AuditService


class AuthService:
    def __init__(self, session: AsyncSession, settings: Settings) -> None:
        self.session = session
        self.settings = settings
        self.users = UserRepository(session)
        self.tokens = TokenRepository(session)
        self.subscriptions = SubscriptionRepository(session)
        self.audit = AuditService(session)

    async def _issue_session_tokens(
        self,
        user: User,
        *,
        user_agent: str | None = None,
    ) -> TokenResponse:
        access_token, expires_at = create_access_token(
            subject=user.id,
            role=user.role.value,
            settings=self.settings,
        )
        raw_refresh = generate_opaque_token()
        refresh_row = RefreshToken(
            user_id=user.id,
            token_hash=hash_opaque_token(raw_refresh),
            user_agent=(user_agent or "")[:255] or None,
            expires_at=datetime.now(timezone.utc)
            + timedelta(days=self.settings.refresh_token_expire_days),
        )
        await self.tokens.create_refresh_token(refresh_row)
        return TokenResponse(
            access_token=access_token,
            refresh_token=raw_refresh,
            expires_at=expires_at,
            user=UserRead.model_validate(user),
        )

    async def register(
        self,
        payload: RegisterRequest,
        *,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> TokenResponse:
        existing = await self.users.get_by_email(payload.email)
        if existing:
            raise ConflictError("An account with this email already exists.")

        user = User(
            email=payload.email.strip().lower(),
            full_name=payload.full_name.strip(),
            hashed_password=hash_password(payload.password),
            role=UserRole.EMPLOYEE,
            is_active=True,
            last_login_at=datetime.now(timezone.utc),
        )
        created = await self.users.create(user)

        free_plan = await self.subscriptions.get_plan_by_code("free")
        if free_plan:
            await self.subscriptions.create_user_subscription(
                UserSubscription(
                    user_id=created.id,
                    plan_id=free_plan.id,
                    status=SubscriptionStatus.ACTIVE,
                )
            )

        tokens = await self._issue_session_tokens(created, user_agent=user_agent)
        await self.audit.record(
            action="auth.register",
            entity_type="user",
            actor=created,
            entity_id=created.id,
            ip_address=ip_address,
        )
        await self.session.commit()
        return tokens

    async def login(
        self,
        payload: LoginRequest,
        *,
        admin_only: bool = False,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> TokenResponse:
        user = await self.users.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError("Invalid email or password.")
        if not user.is_active:
            raise UnauthorizedError("This account has been deactivated.")
        if admin_only and user.role != UserRole.ADMIN:
            raise ForbiddenError("Administrator privileges are required for this portal.")

        user.last_login_at = datetime.now(timezone.utc)
        tokens = await self._issue_session_tokens(user, user_agent=user_agent)
        await self.audit.record(
            action="auth.admin_login" if admin_only else "auth.login",
            entity_type="user",
            actor=user,
            entity_id=user.id,
            ip_address=ip_address,
        )
        await self.session.commit()
        return tokens

    async def refresh(
        self,
        raw_refresh_token: str | None,
        *,
        user_agent: str | None = None,
    ) -> TokenResponse:
        if not raw_refresh_token:
            raise UnauthorizedError("Refresh token is missing.")

        token_row = await self.tokens.get_refresh_by_hash(hash_opaque_token(raw_refresh_token))
        if not token_row or token_row.revoked_at is not None:
            raise UnauthorizedError("Refresh token is invalid or revoked.")

        expires_at = token_row.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= datetime.now(timezone.utc):
            raise UnauthorizedError("Refresh token has expired.")

        user = await self.users.get_by_id(token_row.user_id)
        if not user or not user.is_active:
            raise UnauthorizedError("Account not found or inactive.")

        # Rotate refresh token
        token_row.revoked_at = datetime.now(timezone.utc)
        new_tokens = await self._issue_session_tokens(user, user_agent=user_agent)
        await self.session.commit()
        return new_tokens

    async def logout(
        self,
        raw_refresh_token: str | None,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> None:
        if raw_refresh_token:
            token_row = await self.tokens.get_refresh_by_hash(hash_opaque_token(raw_refresh_token))
            if token_row and token_row.revoked_at is None:
                token_row.revoked_at = datetime.now(timezone.utc)
        if actor:
            await self.audit.record(
                action="auth.logout",
                entity_type="user",
                actor=actor,
                entity_id=actor.id,
                ip_address=ip_address,
            )
        await self.session.commit()

    async def forgot_password(
        self,
        payload: ForgotPasswordRequest,
        *,
        ip_address: str | None = None,
    ) -> ForgotPasswordResponse:
        user = await self.users.get_by_email(payload.email)
        dev_token: str | None = None
        if user and user.is_active:
            raw_token = generate_opaque_token()
            reset_row = PasswordResetToken(
                user_id=user.id,
                token_hash=hash_opaque_token(raw_token),
                expires_at=datetime.now(timezone.utc)
                + timedelta(minutes=self.settings.reset_token_expire_minutes),
            )
            await self.tokens.create_reset_token(reset_row)
            await self.audit.record(
                action="auth.password_reset_requested",
                entity_type="user",
                actor=user,
                entity_id=user.id,
                ip_address=ip_address,
            )
            await self.session.commit()
            if self.settings.environment != "production":
                dev_token = raw_token

        return ForgotPasswordResponse(
            message="If an account matches that email, password reset instructions have been issued.",
            dev_reset_token=dev_token,
        )

    async def reset_password(
        self,
        payload: ResetPasswordRequest,
        *,
        ip_address: str | None = None,
    ) -> None:
        token_row = await self.tokens.get_reset_by_hash(hash_opaque_token(payload.token))
        if not token_row or token_row.used_at is not None:
            raise UnauthorizedError("Invalid or already used password reset token.")

        expires_at = token_row.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= datetime.now(timezone.utc):
            raise UnauthorizedError("Password reset token has expired.")

        user = await self.users.get_by_id(token_row.user_id)
        if not user or not user.is_active:
            raise UnauthorizedError("Account not found or inactive.")

        user.hashed_password = hash_password(payload.new_password)
        token_row.used_at = datetime.now(timezone.utc)
        await self.tokens.revoke_all_user_refresh_tokens(user.id)
        await self.audit.record(
            action="auth.password_reset_completed",
            entity_type="user",
            actor=user,
            entity_id=user.id,
            ip_address=ip_address,
        )
        await self.session.commit()

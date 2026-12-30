from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, require_role
from app.db.session import get_db
from app.models.user import User, UserRole
from app.schemas.admin import AdminUserUpdate, SystemStatsRead
from app.schemas.analytics import AuditLogRead
from app.schemas.auth import UserRead
from app.schemas.common import PaginatedResponse
from app.services.admin_service import AdminService

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/users", response_model=list[UserRead])
async def list_users(
    search: str | None = Query(default=None, max_length=120),
    _admin: User = Depends(require_role(UserRole.ADMIN)),
    session: AsyncSession = Depends(get_db),
) -> list[UserRead]:
    return await AdminService(session).list_users(search=search)


@router.patch("/users/{user_id}", response_model=UserRead)
async def update_user(
    user_id: UUID,
    payload: AdminUserUpdate,
    request: Request,
    admin: User = Depends(require_role(UserRole.ADMIN)),
    session: AsyncSession = Depends(get_db),
) -> UserRead:
    return await AdminService(session).update_user(
        user_id, payload, actor=admin, ip_address=get_client_ip(request)
    )


@router.get("/audit-logs", response_model=PaginatedResponse[AuditLogRead])
async def list_audit_logs(
    action: str | None = Query(default=None),
    entity_type: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=200),
    _admin: User = Depends(require_role(UserRole.ADMIN)),
    session: AsyncSession = Depends(get_db),
) -> PaginatedResponse[AuditLogRead]:
    return await AdminService(session).list_audit_logs(
        action=action, entity_type=entity_type, search=search, page=page, page_size=page_size
    )


@router.get("/stats", response_model=SystemStatsRead)
async def get_system_stats(
    _admin: User = Depends(require_role(UserRole.ADMIN)),
    session: AsyncSession = Depends(get_db),
) -> SystemStatsRead:
    return await AdminService(session).get_system_stats()

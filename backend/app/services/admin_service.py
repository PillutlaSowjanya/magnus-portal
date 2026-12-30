import math
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError, NotFoundError
from app.models.user import User
from app.repositories.audit_repository import AuditRepository
from app.repositories.department_repository import DepartmentRepository
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.role_repository import RoleRepository
from app.repositories.skill_repository import SkillRepository
from app.repositories.token_repository import TokenRepository
from app.repositories.upload_repository import UploadRepository
from app.repositories.user_repository import UserRepository
from app.schemas.admin import AdminUserUpdate, SystemStatsRead
from app.schemas.analytics import AuditLogRead
from app.schemas.auth import UserRead
from app.schemas.common import PaginatedResponse
from app.services.audit_service import AuditService


class AdminService:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.users = UserRepository(session)
        self.audits = AuditRepository(session)
        self.employees = EmployeeRepository(session)
        self.departments = DepartmentRepository(session)
        self.roles = RoleRepository(session)
        self.skills = SkillRepository(session)
        self.uploads = UploadRepository(session)
        self.tokens = TokenRepository(session)
        self.audit = AuditService(session)

    async def list_users(self, *, search: str | None = None) -> list[UserRead]:
        users = await self.users.list_all(search=search)
        return [UserRead.model_validate(u) for u in users]

    async def update_user(
        self,
        user_id: UUID,
        payload: AdminUserUpdate,
        *,
        actor: User,
        ip_address: str | None = None,
    ) -> UserRead:
        target = await self.users.get_by_id(user_id)
        if not target:
            raise NotFoundError("User not found.")

        updates = payload.model_dump(exclude_unset=True)
        if target.id == actor.id and updates.get("is_active") is False:
            raise AppError("You cannot deactivate your own administrator account.")

        for field, value in updates.items():
            if field == "full_name" and isinstance(value, str):
                value = value.strip()
            setattr(target, field, value)

        if updates.get("is_active") is False:
            await self.tokens.revoke_all_user_refresh_tokens(target.id)

        await self.audit.record(
            action="admin.user_updated",
            entity_type="user",
            actor=actor,
            entity_id=target.id,
            details={"fields": sorted(updates.keys()), "target_email": target.email},
            ip_address=ip_address,
        )
        await self.session.commit()
        await self.session.refresh(target)
        return UserRead.model_validate(target)

    async def list_audit_logs(
        self,
        *,
        action: str | None = None,
        entity_type: str | None = None,
        search: str | None = None,
        page: int = 1,
        page_size: int = 30,
    ) -> PaginatedResponse[AuditLogRead]:
        items, total = await self.audits.list_logs(
            action=action,
            entity_type=entity_type,
            search=search,
            page=page,
            page_size=page_size,
        )
        return PaginatedResponse(
            items=[
                AuditLogRead(
                    id=a.id,
                    actor_email=a.actor_email,
                    action=a.action,
                    entity_type=a.entity_type,
                    entity_id=a.entity_id,
                    details=a.details or {},
                    ip_address=a.ip_address,
                    created_at=a.created_at,
                )
                for a in items
            ],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=max(1, math.ceil(total / page_size)),
        )

    async def get_system_stats(self) -> SystemStatsRead:
        total_u, active_u, admin_u, hr_u = await self.users.count_stats()
        audit_count, last_audit = await self.audits.count_and_latest()
        upload_count, storage_bytes = await self.uploads.stats()
        return SystemStatsRead(
            total_users=total_u,
            active_users=active_u,
            admin_users=admin_u,
            hr_users=hr_u,
            total_employees=await self.employees.count_all(),
            total_departments=await self.departments.count_all(),
            total_roles=await self.roles.count_all(),
            total_skills=await self.skills.count_all(),
            total_audit_logs=audit_count,
            total_uploaded_files=upload_count,
            total_storage_bytes=storage_bytes,
            active_refresh_tokens=await self.tokens.count_active_refresh_tokens(),
            last_audit_at=last_audit,
        )

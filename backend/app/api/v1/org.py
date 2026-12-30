from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_role
from app.db.session import get_db
from app.models.user import User, UserRole
from app.repositories.skill_repository import SkillRepository
from app.schemas.department import DepartmentCreate, DepartmentRead, DepartmentUpdate
from app.schemas.role import JobRoleCreate, JobRoleRead, JobRoleUpdate
from app.schemas.skill import SkillRead
from app.services.department_service import DepartmentService
from app.services.role_service import RoleService

router = APIRouter(tags=["Organization"])


@router.get("/departments", response_model=list[DepartmentRead])
async def list_departments(
    include_inactive: bool = Query(default=True),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[DepartmentRead]:
    return await DepartmentService(session).list_departments(include_inactive=include_inactive)


@router.post("/departments", response_model=DepartmentRead, status_code=status.HTTP_201_CREATED)
async def create_department(
    payload: DepartmentCreate,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> DepartmentRead:
    return await DepartmentService(session).create_department(payload)


@router.patch("/departments/{department_id}", response_model=DepartmentRead)
async def update_department(
    department_id: UUID,
    payload: DepartmentUpdate,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> DepartmentRead:
    return await DepartmentService(session).update_department(department_id, payload)


@router.delete("/departments/{department_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_department(
    department_id: UUID,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> Response:
    await DepartmentService(session).delete_department(department_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/roles", response_model=list[JobRoleRead])
async def list_roles(
    department_id: UUID | None = Query(default=None),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[JobRoleRead]:
    return await RoleService(session).list_roles(department_id=department_id)


@router.post("/roles", response_model=JobRoleRead, status_code=status.HTTP_201_CREATED)
async def create_role(
    payload: JobRoleCreate,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> JobRoleRead:
    return await RoleService(session).create_role(payload)


@router.patch("/roles/{role_id}", response_model=JobRoleRead)
async def update_role(
    role_id: UUID,
    payload: JobRoleUpdate,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> JobRoleRead:
    return await RoleService(session).update_role(role_id, payload)


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: UUID,
    _current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> Response:
    await RoleService(session).delete_role(role_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/skills", response_model=list[SkillRead])
async def list_skills(
    search: str | None = Query(default=None, max_length=80),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> list[SkillRead]:
    rows = await SkillRepository(session).list_with_counts(search=search, limit=200)
    return [
        SkillRead(id=s.id, name=s.name, category=s.category, employee_count=cnt, created_at=s.created_at)
        for s, cnt in rows
    ]

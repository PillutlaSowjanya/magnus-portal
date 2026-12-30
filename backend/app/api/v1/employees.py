from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, File, Query, Request, Response, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, get_current_user, require_role
from app.db.session import get_db
from app.models.employee import EmploymentStatus, EmploymentType
from app.models.user import User, UserRole
from app.schemas.common import PaginatedResponse
from app.schemas.csv_nlp import CSVImportReport, NLPQueryRequest, ParsedFilterResponse
from app.schemas.employee import EmployeeCreate, EmployeeRead, EmployeeUpdate
from app.services.csv_service import CSVService
from app.services.employee_service import EmployeeService
from app.services.nlp_filter_service import NLPFilterService

router = APIRouter(prefix="/employees", tags=["Employees"])


@router.get("", response_model=PaginatedResponse[EmployeeRead])
async def list_employees(
    search: str | None = Query(default=None, max_length=120),
    department_id: UUID | None = Query(default=None),
    role_id: UUID | None = Query(default=None),
    status_filter: EmploymentStatus | None = Query(default=None, alias="status"),
    employment_type: EmploymentType | None = Query(default=None),
    country: str | None = Query(default=None, max_length=100),
    city: str | None = Query(default=None, max_length=100),
    skill: str | None = Query(default=None, max_length=80),
    include_deleted: bool = Query(default=False),
    sort_by: str = Query(default="created_at"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=200),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> PaginatedResponse[EmployeeRead]:
    return await EmployeeService(session).list_employees(
        search=search,
        department_id=department_id,
        role_id=role_id,
        status=status_filter,
        employment_type=employment_type,
        country=country,
        city=city,
        skill=skill,
        include_deleted=include_deleted,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )


@router.post("/parse-query", response_model=ParsedFilterResponse)
async def parse_nlp_query(
    payload: NLPQueryRequest,
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> ParsedFilterResponse:
    return await NLPFilterService(session).parse(payload.query)


@router.get("/export")
async def export_employees_csv(
    search: str | None = Query(default=None, max_length=120),
    department_id: UUID | None = Query(default=None),
    role_id: UUID | None = Query(default=None),
    status_filter: EmploymentStatus | None = Query(default=None, alias="status"),
    employment_type: EmploymentType | None = Query(default=None),
    country: str | None = Query(default=None, max_length=100),
    city: str | None = Query(default=None, max_length=100),
    skill: str | None = Query(default=None, max_length=80),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    rows = await EmployeeService(session).list_all_for_export(
        search=search,
        department_id=department_id,
        role_id=role_id,
        status=status_filter,
        employment_type=employment_type,
        country=country,
        city=city,
        skill=skill,
    )
    csv_text = CSVService(session).build_export_csv(rows)
    return StreamingResponse(
        iter([csv_text]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="employees.csv"'},
    )


@router.post("/import", response_model=CSVImportReport)
async def import_employees_csv(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> CSVImportReport:
    raw = await file.read()
    return await CSVService(session).import_employees_csv(
        raw, actor=current_user, ip_address=get_client_ip(request)
    )


@router.get("/{employee_id}", response_model=EmployeeRead)
async def get_employee(
    employee_id: UUID,
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
) -> EmployeeRead:
    return await EmployeeService(session).get_employee(employee_id)


@router.post("", response_model=EmployeeRead, status_code=status.HTTP_201_CREATED)
async def create_employee(
    payload: EmployeeCreate,
    request: Request,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> EmployeeRead:
    return await EmployeeService(session).create_employee(
        payload, actor=current_user, ip_address=get_client_ip(request)
    )


@router.patch("/{employee_id}", response_model=EmployeeRead)
async def update_employee(
    employee_id: UUID,
    payload: EmployeeUpdate,
    request: Request,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> EmployeeRead:
    return await EmployeeService(session).update_employee(
        employee_id, payload, actor=current_user, ip_address=get_client_ip(request)
    )


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_employee(
    employee_id: UUID,
    request: Request,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> Response:
    await EmployeeService(session).delete_employee(
        employee_id, actor=current_user, ip_address=get_client_ip(request)
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{employee_id}/restore", response_model=EmployeeRead)
async def restore_employee(
    employee_id: UUID,
    request: Request,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.HR)),
    session: AsyncSession = Depends(get_db),
) -> EmployeeRead:
    return await EmployeeService(session).restore_employee(
        employee_id, actor=current_user, ip_address=get_client_ip(request)
    )

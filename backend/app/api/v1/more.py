from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, Request, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_client_ip, get_current_user
from app.core.config import Settings, get_settings
from app.db.session import get_db
from app.models.user import User
from app.schemas.more import AutocompleteItem, MoreModuleInfo, UploadedFileRead
from app.services.more_service import MoreService

router = APIRouter(prefix="/more", tags=["More Modules"])


@router.get("/modules", response_model=list[MoreModuleInfo])
async def list_modules(
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> list[MoreModuleInfo]:
    return MoreService(session, settings).list_modules()


@router.get("/autocomplete", response_model=list[AutocompleteItem])
async def autocomplete(
    q: str = Query(default="", max_length=120),
    scope: str = Query(default="all", pattern="^(all|employees|skills|cities|countries)$"),
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> list[AutocompleteItem]:
    return await MoreService(session, settings).autocomplete(q, scope=scope)


@router.get("/images", response_model=list[UploadedFileRead])
async def list_images(
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> list[UploadedFileRead]:
    return await MoreService(session, settings).list_images()


@router.post("/images", response_model=UploadedFileRead, status_code=status.HTTP_201_CREATED)
async def upload_image(
    request: Request,
    file: UploadFile = File(...),
    caption: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UploadedFileRead:
    data = await file.read()
    return await MoreService(session, settings).upload_image(
        filename=file.filename or "upload.png",
        content_type=file.content_type or "application/octet-stream",
        data=data,
        caption=caption,
        actor=current_user,
        ip_address=get_client_ip(request),
    )


@router.get("/images/{file_id}/content")
async def get_image_content(
    file_id: UUID,
    _current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Response:
    data, content_type, filename = await MoreService(session, settings).get_image_bytes(file_id)
    return Response(
        content=data,
        media_type=content_type,
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )


@router.delete("/images/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_image(
    file_id: UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Response:
    await MoreService(session, settings).delete_image(
        file_id, actor=current_user, ip_address=get_client_ip(request)
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)

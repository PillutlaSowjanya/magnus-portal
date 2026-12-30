from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import NotFoundError
from app.models.uploaded_file import UploadedFile
from app.models.user import User
from app.repositories.employee_repository import EmployeeRepository
from app.repositories.skill_repository import SkillRepository
from app.repositories.upload_repository import UploadRepository
from app.schemas.more import AutocompleteItem, MoreModuleInfo, UploadedFileRead
from app.services.audit_service import AuditService
from app.services.storage_service import build_storage

DEFAULT_MORE_MODULES: list[MoreModuleInfo] = [
    MoreModuleInfo(slug="tabs", title="Multiple Tabs", description="Nested & keyboard-accessible tab interfaces.", category="Navigation"),
    MoreModuleInfo(slug="menu", title="Menu & Sub-Menus", description="Interactive multi-level command & context menus.", category="Navigation"),
    MoreModuleInfo(slug="autocomplete", title="Autocomplete", description="Live debounced autocomplete backed by DB skills, cities & employees.", category="Data Entry", backend_backed=True),
    MoreModuleInfo(slug="collapsible", title="Collapsible Content", description="Single and multi-expand accordion panels.", category="Layout"),
    MoreModuleInfo(slug="images", title="Images & Uploads", description="Upload, caption, preview, and delete images via storage abstraction.", category="Media", backend_backed=True),
    MoreModuleInfo(slug="slider", title="Slider Controls", description="Interactive range sliders with live derived metrics.", category="Controls"),
    MoreModuleInfo(slug="tooltips", title="Tooltips & Popovers", description="Accessible contextual hints and rich hovercards.", category="Feedback"),
    MoreModuleInfo(slug="popups", title="Popups & Dialogs", description="Confirmations, alerts, drawers, and chained modals.", category="Feedback"),
    MoreModuleInfo(slug="links", title="Links & Status Checks", description="Working, external, anchor, and status-code preview links.", category="Navigation"),
    MoreModuleInfo(slug="css-properties", title="CSS Properties", description="Interactive token, badge, button, and elevation playground.", category="Design System"),
    MoreModuleInfo(slug="iframes", title="iFrames", description="Sandboxed embedded preview frames with strict allow rules.", category="Layout"),
]


class MoreService:
    def __init__(self, session: AsyncSession, settings: Settings) -> None:
        self.session = session
        self.settings = settings
        self.employees = EmployeeRepository(session)
        self.skills = SkillRepository(session)
        self.uploads = UploadRepository(session)
        self.storage = build_storage(settings)
        self.audit = AuditService(session)

    def list_modules(self) -> list[MoreModuleInfo]:
        return DEFAULT_MORE_MODULES

    async def autocomplete(self, q: str, *, scope: str = "all") -> list[AutocompleteItem]:
        query = q.strip()
        items: list[AutocompleteItem] = []

        if scope in ("all", "employees"):
            rows, _ = await self.employees.list_employees(search=query or None, page=1, page_size=6)
            for emp, dept_name, role_title, *_ in rows:
                items.append(
                    AutocompleteItem(
                        label=f"{emp.first_name} {emp.last_name}",
                        value=emp.email,
                        category="employee",
                        subtitle=f"{emp.employee_code} · {role_title or dept_name or emp.city}",
                    )
                )

        if scope in ("all", "skills"):
            skill_rows = await self.skills.list_with_counts(search=query or None, limit=8)
            for skill, count in skill_rows:
                items.append(
                    AutocompleteItem(
                        label=skill.name,
                        value=skill.name,
                        category="skill",
                        subtitle=f"{skill.category} · {count} employee(s)",
                    )
                )

        if scope in ("all", "cities"):
            for city in await self.employees.distinct_cities(search=query or None, limit=6):
                items.append(
                    AutocompleteItem(label=city, value=city, category="city", subtitle="Location")
                )

        if scope in ("all", "countries"):
            for country in await self.employees.distinct_countries(search=query or None, limit=6):
                items.append(
                    AutocompleteItem(
                        label=country, value=country, category="country", subtitle="Country"
                    )
                )

        return items

    def _to_read(self, row: UploadedFile) -> UploadedFileRead:
        return UploadedFileRead(
            id=row.id,
            filename=row.filename,
            content_type=row.content_type,
            size_bytes=row.size_bytes,
            caption=row.caption,
            url=f"{self.settings.api_v1_prefix}/more/images/{row.id}/content",
            created_at=row.created_at,
        )

    async def list_images(self) -> list[UploadedFileRead]:
        rows = await self.uploads.list_all()
        return [self._to_read(r) for r in rows]

    async def upload_image(
        self,
        *,
        filename: str,
        content_type: str,
        data: bytes,
        caption: str | None = None,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> UploadedFileRead:
        stored_name = self.storage.save(data, content_type=content_type)
        row = UploadedFile(
            filename=filename[:255],
            stored_name=stored_name,
            content_type=content_type,
            size_bytes=len(data),
            caption=caption.strip()[:255] if caption else None,
            uploaded_by=actor.id if actor else None,
        )
        created = await self.uploads.create(row)
        await self.audit.record(
            action="more.image_uploaded",
            entity_type="uploaded_file",
            actor=actor,
            entity_id=created.id,
            details={"filename": created.filename, "size_bytes": created.size_bytes},
            ip_address=ip_address,
        )
        await self.session.commit()
        return self._to_read(created)

    async def get_image_bytes(self, file_id: UUID) -> tuple[bytes, str, str]:
        row = await self.uploads.get_by_id(file_id)
        if not row:
            raise NotFoundError("Image not found.")
        return self.storage.read(row.stored_name), row.content_type, row.filename

    async def delete_image(
        self,
        file_id: UUID,
        *,
        actor: User | None = None,
        ip_address: str | None = None,
    ) -> None:
        row = await self.uploads.get_by_id(file_id)
        if not row:
            raise NotFoundError("Image not found.")
        stored_name = row.stored_name
        filename = row.filename
        await self.uploads.delete(row)
        await self.audit.record(
            action="more.image_deleted",
            entity_type="uploaded_file",
            actor=actor,
            entity_id=file_id,
            details={"filename": filename},
            ip_address=ip_address,
        )
        await self.session.commit()
        self.storage.delete(stored_name)

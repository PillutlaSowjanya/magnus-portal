from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class AutocompleteItem(BaseModel):
    label: str
    value: str
    category: str
    subtitle: str | None = None


class UploadedFileRead(ORMModel):
    id: UUID
    filename: str
    content_type: str
    size_bytes: int
    caption: str | None = None
    url: str
    created_at: datetime


class MoreModuleInfo(BaseModel):
    slug: str
    title: str
    description: str
    category: str
    backend_backed: bool = False


class UploadedFileUpdate(BaseModel):
    caption: str | None = Field(default=None, max_length=255)

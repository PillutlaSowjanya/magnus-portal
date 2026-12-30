from pathlib import Path
from typing import Protocol
from uuid import uuid4

from app.core.config import Settings
from app.core.exceptions import AppError

ALLOWED_IMAGE_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
}


class StorageBackend(Protocol):
    def save(self, data: bytes, *, content_type: str) -> str: ...
    def read(self, stored_name: str) -> bytes: ...
    def delete(self, stored_name: str) -> None: ...


def validate_upload(data: bytes, *, content_type: str, max_size_bytes: int) -> str:
    ext = ALLOWED_IMAGE_TYPES.get(content_type)
    if not ext:
        raise AppError("Unsupported image type. Allowed: PNG, JPEG, WEBP, GIF.")
    if len(data) == 0:
        raise AppError("Uploaded file is empty.")
    if len(data) > max_size_bytes:
        raise AppError(
            f"File exceeds maximum allowed size ({max_size_bytes // (1024 * 1024)} MB)."
        )
    return ext


class LocalFileStorage:
    def __init__(self, root_dir: str, max_size_bytes: int) -> None:
        self.root = Path(root_dir).resolve()
        self.max_size_bytes = max_size_bytes
        self.root.mkdir(parents=True, exist_ok=True)

    def _safe_path(self, stored_name: str) -> Path:
        candidate = (self.root / Path(stored_name).name).resolve()
        if self.root not in candidate.parents:
            raise AppError("Invalid file path.")
        return candidate

    def save(self, data: bytes, *, content_type: str) -> str:
        ext = validate_upload(data, content_type=content_type, max_size_bytes=self.max_size_bytes)
        stored_name = f"{uuid4().hex}{ext}"
        self._safe_path(stored_name).write_bytes(data)
        return stored_name

    def read(self, stored_name: str) -> bytes:
        path = self._safe_path(stored_name)
        if not path.exists():
            raise AppError("Stored file not found.", status_code=404)
        return path.read_bytes()

    def delete(self, stored_name: str) -> None:
        path = self._safe_path(stored_name)
        if path.exists():
            path.unlink()


class R2FileStorage:
    """Cloudflare R2 (S3-compatible) storage backend. Requires optional `boto3` package."""

    def __init__(
        self,
        *,
        endpoint_url: str,
        access_key_id: str,
        secret_access_key: str,
        bucket: str,
        max_size_bytes: int,
    ) -> None:
        try:
            import boto3  # type: ignore[import-not-found]
        except ImportError as exc:
            raise AppError(
                "STORAGE_BACKEND=r2 requires the optional 'boto3' package. "
                "Install it with `pip install boto3`.",
                status_code=500,
            ) from exc

        self.bucket = bucket
        self.max_size_bytes = max_size_bytes
        self.client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=access_key_id,
            aws_secret_access_key=secret_access_key,
            region_name="auto",
        )

    def save(self, data: bytes, *, content_type: str) -> str:
        ext = validate_upload(data, content_type=content_type, max_size_bytes=self.max_size_bytes)
        key = f"uploads/{uuid4().hex}{ext}"
        self.client.put_object(Bucket=self.bucket, Key=key, Body=data, ContentType=content_type)
        return key

    def read(self, stored_name: str) -> bytes:
        resp = self.client.get_object(Bucket=self.bucket, Key=stored_name)
        return resp["Body"].read()

    def delete(self, stored_name: str) -> None:
        self.client.delete_object(Bucket=self.bucket, Key=stored_name)


def build_storage(settings: Settings) -> StorageBackend:
    if settings.storage_backend == "r2":
        if not all(
            [
                settings.r2_endpoint_url,
                settings.r2_access_key_id,
                settings.r2_secret_access_key,
                settings.r2_bucket,
            ]
        ):
            raise AppError(
                "STORAGE_BACKEND=r2 requires R2_ENDPOINT_URL, R2_ACCESS_KEY_ID, "
                "R2_SECRET_ACCESS_KEY, and R2_BUCKET.",
                status_code=500,
            )
        return R2FileStorage(
            endpoint_url=settings.r2_endpoint_url or "",
            access_key_id=settings.r2_access_key_id or "",
            secret_access_key=settings.r2_secret_access_key or "",
            bucket=settings.r2_bucket or "",
            max_size_bytes=settings.max_upload_size_bytes,
        )
    return LocalFileStorage(settings.upload_dir, settings.max_upload_size_bytes)

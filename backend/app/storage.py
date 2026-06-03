from __future__ import annotations

import mimetypes
import shutil
import uuid
from pathlib import Path
from typing import BinaryIO, Iterator

from fastapi import HTTPException, UploadFile, status

from .config import get_settings

CHUNK_SIZE = 1024 * 1024  # 1 MiB


def _extension_of(filename: str) -> str:
    return Path(filename).suffix.lower().lstrip(".")


def _safe_filename(filename: str) -> str:
    name = Path(filename).name
    return name.replace("\\", "_").replace("/", "_") or "upload"


def guess_mime_type(filename: str, fallback: str | None = None) -> str:
    mime, _ = mimetypes.guess_type(filename)
    return mime or fallback or "application/octet-stream"


def validate_upload(upload: UploadFile) -> None:
    settings = get_settings()
    ext = _extension_of(upload.filename or "")
    if ext not in settings.allowed_extensions:
        allowed = ", ".join(sorted(settings.allowed_extensions))
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported file type '.{ext}'. Allowed: {allowed}",
        )


def save_upload(upload: UploadFile, report_id: uuid.UUID) -> tuple[Path, int, str]:
    """Stream `upload` to disk under storage/reports/{report_id}/.

    Returns (path_relative_to_storage_dir, size_bytes, mime_type).
    Enforces MAX_UPLOAD_MB while streaming so we never buffer huge files.
    """
    settings = get_settings()
    validate_upload(upload)

    safe_name = _safe_filename(upload.filename or "upload")
    target_dir = settings.storage_dir / "reports" / str(report_id)
    target_dir.mkdir(parents=True, exist_ok=True)
    target_path = target_dir / safe_name

    size = 0
    max_bytes = settings.max_upload_bytes

    try:
        with target_path.open("wb") as out:
            while True:
                chunk = upload.file.read(CHUNK_SIZE)
                if not chunk:
                    break
                size += len(chunk)
                if size > max_bytes:
                    out.close()
                    _cleanup(target_dir)
                    raise HTTPException(
                        status_code=413,
                        detail=f"File exceeds maximum size of {settings.max_upload_mb} MB",
                    )
                out.write(chunk)
    except HTTPException:
        raise
    except Exception:
        _cleanup(target_dir)
        raise

    mime_type = guess_mime_type(safe_name, upload.content_type)
    relative = target_path.relative_to(settings.storage_dir)
    return relative, size, mime_type


def absolute_path(relative_stored_path: str) -> Path:
    settings = get_settings()
    return (settings.storage_dir / relative_stored_path).resolve()


def stream_file(relative_stored_path: str) -> Iterator[bytes]:
    path = absolute_path(relative_stored_path)
    if not path.exists() or not path.is_file():
        raise HTTPException(status_code=404, detail="File missing from storage")
    with path.open("rb") as fp:
        yield from _iter_chunks(fp)


def delete_file(relative_stored_path: str) -> None:
    settings = get_settings()
    abs_path = absolute_path(relative_stored_path)
    try:
        if abs_path.exists():
            abs_path.unlink()
        parent = abs_path.parent
        if parent.exists() and parent.is_dir() and parent != settings.storage_dir:
            try:
                next(parent.iterdir())
            except StopIteration:
                parent.rmdir()
    except FileNotFoundError:
        pass


def _iter_chunks(fp: BinaryIO) -> Iterator[bytes]:
    while True:
        data = fp.read(CHUNK_SIZE)
        if not data:
            break
        yield data


def _cleanup(directory: Path) -> None:
    if directory.exists() and directory.is_dir():
        shutil.rmtree(directory, ignore_errors=True)

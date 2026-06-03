from __future__ import annotations

import uuid
from typing import List, Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from .. import storage
from ..database import get_db
from ..models import Report, Tag
from ..schemas import ReportListResponse, ReportRead
from ..services import get_or_create_tags, parse_tag_names

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post("", response_model=ReportRead, status_code=status.HTTP_201_CREATED)
def upload_report(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=1, max_length=255),
    author: str = Form(..., min_length=1, max_length=120),
    description: Optional[str] = Form(None),
    tags: Optional[str] = Form(None, description="Comma-separated tag names"),
    db: Session = Depends(get_db),
) -> ReportRead:
    if not file.filename:
        raise HTTPException(status_code=400, detail="File is required")

    report_id = uuid.uuid4()
    storage.validate_upload(file)

    relative_path, size_bytes, mime_type = storage.save_upload(file, report_id)

    try:
        report = Report(
            id=report_id,
            title=title.strip(),
            description=(description or "").strip() or None,
            author=author.strip(),
            original_filename=file.filename,
            stored_path=str(relative_path),
            mime_type=mime_type,
            size_bytes=size_bytes,
        )
        report.tags = get_or_create_tags(db, parse_tag_names(tags))
        db.add(report)
        db.commit()
        db.refresh(report)
    except Exception:
        storage.delete_file(str(relative_path))
        db.rollback()
        raise

    return ReportRead.model_validate(report)


@router.get("", response_model=ReportListResponse)
def list_reports(
    q: Optional[str] = Query(None, description="Search across title, description, author"),
    tag: List[str] = Query(default_factory=list, description="Filter by tag name (repeatable)"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort: str = Query("-created_at", pattern=r"^-?(created_at|title|size_bytes)$"),
    db: Session = Depends(get_db),
) -> ReportListResponse:
    stmt = select(Report).options(selectinload(Report.tags))

    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Report.title.ilike(like),
                Report.description.ilike(like),
                Report.author.ilike(like),
            )
        )

    if tag:
        normalized = [t.strip().lower() for t in tag if t and t.strip()]
        if normalized:
            for name in normalized:
                stmt = stmt.where(Report.tags.any(Tag.name == name))

    direction_desc = sort.startswith("-")
    sort_field = sort.lstrip("-")
    column = {
        "created_at": Report.created_at,
        "title": Report.title,
        "size_bytes": Report.size_bytes,
    }[sort_field]
    stmt = stmt.order_by(column.desc() if direction_desc else column.asc())

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    offset = (page - 1) * page_size
    items = db.scalars(stmt.offset(offset).limit(page_size)).unique().all()

    return ReportListResponse(
        items=[ReportRead.model_validate(item) for item in items],
        total=int(total),
        page=page,
        page_size=page_size,
    )


@router.get("/{report_id}", response_model=ReportRead)
def get_report(report_id: uuid.UUID, db: Session = Depends(get_db)) -> ReportRead:
    report = _get_or_404(db, report_id)
    return ReportRead.model_validate(report)


@router.get("/{report_id}/download")
def download_report(report_id: uuid.UUID, db: Session = Depends(get_db)) -> StreamingResponse:
    report = _get_or_404(db, report_id)
    filename = report.original_filename
    encoded = quote(filename)
    headers = {
        "Content-Disposition": f"attachment; filename=\"{filename}\"; filename*=UTF-8''{encoded}",
        "Content-Length": str(report.size_bytes),
    }
    return StreamingResponse(
        storage.stream_file(report.stored_path),
        media_type=report.mime_type,
        headers=headers,
    )


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(report_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    report = _get_or_404(db, report_id)
    stored_path = report.stored_path
    db.delete(report)
    db.commit()
    storage.delete_file(stored_path)


def _get_or_404(db: Session, report_id: uuid.UUID) -> Report:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report

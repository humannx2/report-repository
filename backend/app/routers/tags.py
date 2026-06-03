from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Tag, report_tags
from ..schemas import TagWithCount

router = APIRouter(prefix="/tags", tags=["tags"])


@router.get("", response_model=List[TagWithCount])
def list_tags(db: Session = Depends(get_db)) -> List[TagWithCount]:
    stmt = (
        select(Tag.id, Tag.name, func.count(report_tags.c.report_id).label("report_count"))
        .outerjoin(report_tags, report_tags.c.tag_id == Tag.id)
        .group_by(Tag.id, Tag.name)
        .order_by(Tag.name.asc())
    )
    rows = db.execute(stmt).all()
    return [TagWithCount(id=row.id, name=row.name, report_count=row.report_count) for row in rows]

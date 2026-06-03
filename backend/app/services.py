from __future__ import annotations

from typing import Iterable

from slugify import slugify
from sqlalchemy.orm import Session

from .models import Tag


def parse_tag_names(raw: str | None) -> list[str]:
    if not raw:
        return []
    seen: set[str] = set()
    result: list[str] = []
    for piece in raw.split(","):
        name = slugify(piece, max_length=64)
        if name and name not in seen:
            seen.add(name)
            result.append(name)
    return result


def get_or_create_tags(db: Session, names: Iterable[str]) -> list[Tag]:
    names = list(dict.fromkeys(n for n in names if n))
    if not names:
        return []

    existing = {t.name: t for t in db.query(Tag).filter(Tag.name.in_(names)).all()}
    tags: list[Tag] = []
    for name in names:
        tag = existing.get(name)
        if tag is None:
            tag = Tag(name=name)
            db.add(tag)
            existing[name] = tag
        tags.append(tag)
    db.flush()
    return tags

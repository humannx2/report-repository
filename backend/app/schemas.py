from __future__ import annotations

import uuid
from datetime import datetime
from typing import List

from pydantic import BaseModel, ConfigDict, Field


class TagRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class TagWithCount(TagRead):
    report_count: int = 0


class ReportBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None, max_length=10_000)
    author: str = Field(..., min_length=1, max_length=120)


class ReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str | None
    author: str
    original_filename: str
    mime_type: str
    size_bytes: int
    created_at: datetime
    updated_at: datetime
    tags: List[TagRead] = []


class ReportListResponse(BaseModel):
    items: List[ReportRead]
    total: int
    page: int
    page_size: int

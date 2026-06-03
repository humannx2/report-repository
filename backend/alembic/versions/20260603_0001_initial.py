"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-06-03 00:00:00

"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tags",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(length=64), nullable=False, unique=True),
    )
    op.create_index("ix_tags_name", "tags", ["name"], unique=True)

    op.create_table(
        "reports",
        sa.Column("id", sa.CHAR(length=36), primary_key=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("author", sa.String(length=120), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_path", sa.String(length=512), nullable=False),
        sa.Column("mime_type", sa.String(length=127), nullable=False),
        sa.Column("size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_reports_title", "reports", ["title"])
    op.create_index("ix_reports_author", "reports", ["author"])
    op.create_index("ix_reports_created_at", "reports", ["created_at"])

    op.create_table(
        "report_tags",
        sa.Column(
            "report_id",
            sa.CHAR(length=36),
            sa.ForeignKey("reports.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "tag_id",
            sa.Integer(),
            sa.ForeignKey("tags.id", ondelete="CASCADE"),
            primary_key=True,
        ),
    )


def downgrade() -> None:
    op.drop_table("report_tags")
    op.drop_index("ix_reports_created_at", table_name="reports")
    op.drop_index("ix_reports_author", table_name="reports")
    op.drop_index("ix_reports_title", table_name="reports")
    op.drop_table("reports")
    op.drop_index("ix_tags_name", table_name="tags")
    op.drop_table("tags")

"""Initial Notebound schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-12 16:20:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "chapters",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_chapters_position", "chapters", ["position"])

    op.create_table(
        "topics",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("chapter_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["chapter_id"], ["chapters.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_topics_chapter_id", "topics", ["chapter_id"])
    op.create_index("ix_topics_position", "topics", ["position"])

    op.create_table(
        "sections",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("topic_id", sa.Integer(), nullable=False),
        sa.Column("header", sa.String(length=200), nullable=False),
        sa.Column("note_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("code", sa.Text(), nullable=True),
        sa.Column("code_language", sa.String(length=20), nullable=True),
        sa.Column("example", sa.Text(), nullable=True),
        sa.Column("position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "code_language IS NULL OR code_language IN ('python', 'jsx', 'php', 'sql')",
            name="ck_sections_code_language",
        ),
        sa.ForeignKeyConstraint(["topic_id"], ["topics.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_sections_topic_id", "sections", ["topic_id"])
    op.create_index("ix_sections_position", "sections", ["position"])


def downgrade() -> None:
    op.drop_index("ix_sections_position", table_name="sections")
    op.drop_index("ix_sections_topic_id", table_name="sections")
    op.drop_table("sections")

    op.drop_index("ix_topics_position", table_name="topics")
    op.drop_index("ix_topics_chapter_id", table_name="topics")
    op.drop_table("topics")

    op.drop_index("ix_chapters_position", table_name="chapters")
    op.drop_table("chapters")

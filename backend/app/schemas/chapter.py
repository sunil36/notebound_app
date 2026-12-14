from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator


class _TrimmedTitleMixin(BaseModel):
    @field_validator("title", mode="before", check_fields=False)
    @classmethod
    def _strip_title(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class ChapterCreate(_TrimmedTitleMixin):
    title: str = Field(..., min_length=1, max_length=120)


class ChapterUpdate(_TrimmedTitleMixin):
    title: str = Field(..., min_length=1, max_length=120)


class ReorderPayload(BaseModel):
    ordered_ids: list[int] = Field(..., min_length=1)

    @field_validator("ordered_ids")
    @classmethod
    def _unique_ids(cls, value: list[int]) -> list[int]:
        if len(value) != len(set(value)):
            raise ValueError("ordered_ids must not contain duplicates.")
        return value


class ChapterTopicBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chapter_id: int
    title: str
    position: int
    section_count: int = 0


class ChapterSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    position: int
    topic_count: int
    topics: list[ChapterTopicBrief] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class ChapterDetail(ChapterSummary):
    pass

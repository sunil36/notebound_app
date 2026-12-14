from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.section import SectionRead, SectionUpsert


class TopicCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)

    @field_validator("title", mode="before")
    @classmethod
    def _strip_title(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class TopicUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    chapter_id: int | None = Field(default=None, gt=0)

    @field_validator("title", mode="before")
    @classmethod
    def _strip_title(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class TopicFullUpdate(BaseModel):
    chapter_id: int = Field(..., gt=0)
    title: str = Field(..., min_length=1, max_length=160)
    sections: list[SectionUpsert] = Field(default_factory=list)

    @field_validator("title", mode="before")
    @classmethod
    def _strip_title(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value


class TopicSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    chapter_id: int
    title: str
    position: int
    section_count: int = 0
    created_at: datetime
    updated_at: datetime


class TopicListItem(TopicSummary):
    chapter_title: str
    chapter_position: int


class TopicDetail(TopicSummary):
    chapter_title: str
    chapter_position: int
    sections: list[SectionRead] = Field(default_factory=list)

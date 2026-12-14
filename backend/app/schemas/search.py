from typing import Literal
from pydantic import BaseModel, Field


MatchField = Literal["chapter", "topic", "header", "note", "code", "example"]


class SearchMatch(BaseModel):
    chapter_id: int
    chapter_title: str
    chapter_position: int
    topic_id: int | None = None
    topic_title: str | None = None
    section_id: int | None = None
    section_header: str | None = None
    match_field: MatchField
    snippet: str


class SearchResponse(BaseModel):
    query: str
    total: int
    results: list[SearchMatch] = Field(default_factory=list)

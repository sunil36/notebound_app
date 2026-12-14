from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.section import CodeLanguage


class SectionBase(BaseModel):
    header: str = Field(..., min_length=1, max_length=200)
    note_text: str = Field(default="")
    code: str | None = Field(default=None)
    code_language: CodeLanguage | None = Field(default=None)
    example: str | None = Field(default=None)

    @field_validator("header", mode="before")
    @classmethod
    def _strip_header(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("code", "example", mode="before")
    @classmethod
    def _empty_to_none(cls, value: object) -> object:
        if isinstance(value, str) and value == "":
            return None
        return value

    @model_validator(mode="after")
    def _normalize_code_language(self) -> "SectionBase":
        if self.code is None:
            self.code_language = None
        elif self.code_language is None:
            self.code_language = CodeLanguage.PYTHON
        return self


class SectionCreate(SectionBase):
    pass


class SectionUpdate(BaseModel):
    header: str | None = Field(default=None, min_length=1, max_length=200)
    note_text: str | None = Field(default=None)
    code: str | None = Field(default=None)
    code_language: CodeLanguage | None = Field(default=None)
    example: str | None = Field(default=None)

    @field_validator("header", mode="before")
    @classmethod
    def _strip_header(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("code", "example", mode="before")
    @classmethod
    def _empty_to_none(cls, value: object) -> object:
        if isinstance(value, str) and value == "":
            return None
        return value


class SectionUpsert(SectionBase):
    id: int | None = None


class SectionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    topic_id: int
    header: str
    note_text: str
    code: str | None
    code_language: CodeLanguage | None
    example: str | None
    position: int
    created_at: datetime
    updated_at: datetime

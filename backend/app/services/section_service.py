from sqlalchemy.orm import Session

from app.exceptions import NotFoundError, ValidationError
from app.repositories.section_repo import SectionRepository
from app.repositories.topic_repo import TopicRepository
from app.schemas.section import SectionCreate, SectionRead, SectionUpdate


class SectionService:
    def __init__(self, db: Session) -> None:
        self.repo = SectionRepository(db)
        self.topic_repo = TopicRepository(db)

    def create_section(self, topic_id: int, payload: SectionCreate) -> SectionRead:
        if not self.topic_repo.get_by_id(topic_id):
            raise NotFoundError("Topic", topic_id)
        lang_value = payload.code_language.value if payload.code_language is not None else None
        section = self.repo.create(
            topic_id=topic_id,
            header=payload.header,
            note_text=payload.note_text,
            code=payload.code,
            code_language=lang_value,
            example=payload.example,
        )
        return SectionRead.model_validate(section)

    def update_section(self, section_id: int, payload: SectionUpdate) -> SectionRead:
        section = self.repo.get_by_id(section_id)
        if not section:
            raise NotFoundError("Section", section_id)
        values = payload.model_dump(exclude_unset=True)
        if "code_language" in values and values["code_language"] is not None:
            values["code_language"] = values["code_language"].value
        if "code" in values and values["code"] is None:
            values["code_language"] = None
        elif values.get("code") is not None and values.get("code_language") is None and section.code_language is None:
            values["code_language"] = "python"
        updated = self.repo.update(section, values)
        return SectionRead.model_validate(updated)

    def delete_section(self, section_id: int) -> None:
        section = self.repo.get_by_id(section_id)
        if not section:
            raise NotFoundError("Section", section_id)
        self.repo.delete(section)

    def reorder_sections(self, topic_id: int, ordered_ids: list[int]) -> list[SectionRead]:
        if not self.topic_repo.get_by_id(topic_id):
            raise NotFoundError("Topic", topic_id)
        existing_ids = {sec.id for sec in self.repo.list_by_topic(topic_id)}
        if set(ordered_ids) != existing_ids:
            raise ValidationError("ordered_ids must contain all section IDs in the topic exactly once.")
        return [SectionRead.model_validate(sec) for sec in self.repo.reorder(topic_id, ordered_ids)]

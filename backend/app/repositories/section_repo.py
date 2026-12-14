from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.section import Section


class SectionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, section_id: int) -> Section | None:
        return self.db.scalar(select(Section).where(Section.id == section_id))

    def list_by_topic(self, topic_id: int) -> list[Section]:
        stmt = (
            select(Section)
            .where(Section.topic_id == topic_id)
            .order_by(Section.position.asc(), Section.id.asc())
        )
        return list(self.db.scalars(stmt).all())

    def next_position(self, topic_id: int) -> int:
        max_pos = self.db.scalar(select(func.max(Section.position)).where(Section.topic_id == topic_id))
        return 0 if max_pos is None else max_pos + 1

    def create(
        self,
        topic_id: int,
        header: str,
        note_text: str,
        code: str | None,
        code_language: str | None,
        example: str | None,
    ) -> Section:
        section = Section(
            topic_id=topic_id,
            header=header,
            note_text=note_text,
            code=code,
            code_language=code_language,
            example=example,
            position=self.next_position(topic_id),
        )
        self.db.add(section)
        self.db.commit()
        self.db.refresh(section)
        return section

    def update(self, section: Section, values: dict[str, object]) -> Section:
        for field, value in values.items():
            setattr(section, field, value)
        self.db.commit()
        self.db.refresh(section)
        return section

    def delete(self, section: Section) -> None:
        self.db.delete(section)
        self.db.commit()

    def reorder(self, topic_id: int, ordered_ids: list[int]) -> list[Section]:
        sections = self.list_by_topic(topic_id)
        by_id = {sec.id: sec for sec in sections}
        for position, section_id in enumerate(ordered_ids):
            by_id[section_id].position = position
        self.db.commit()
        return self.list_by_topic(topic_id)

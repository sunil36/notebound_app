from sqlalchemy.orm import Session

from app.exceptions import NotFoundError, ValidationError
from app.models.section import Section
from app.models.topic import Topic
from app.repositories.chapter_repo import ChapterRepository
from app.repositories.topic_repo import TopicRepository
from app.schemas.section import SectionRead
from app.schemas.topic import TopicDetail, TopicFullUpdate, TopicListItem, TopicSummary, TopicUpdate


def _to_summary(topic: Topic) -> TopicSummary:
    return TopicSummary(
        id=topic.id,
        chapter_id=topic.chapter_id,
        title=topic.title,
        position=topic.position,
        section_count=len(topic.sections),
        created_at=topic.created_at,
        updated_at=topic.updated_at,
    )


def _to_list_item(topic: Topic) -> TopicListItem:
    return TopicListItem(
        id=topic.id,
        chapter_id=topic.chapter_id,
        title=topic.title,
        position=topic.position,
        section_count=len(topic.sections),
        chapter_title=topic.chapter.title,
        chapter_position=topic.chapter.position,
        created_at=topic.created_at,
        updated_at=topic.updated_at,
    )


def _to_detail(topic: Topic) -> TopicDetail:
    return TopicDetail(
        id=topic.id,
        chapter_id=topic.chapter_id,
        title=topic.title,
        position=topic.position,
        section_count=len(topic.sections),
        chapter_title=topic.chapter.title,
        chapter_position=topic.chapter.position,
        sections=[SectionRead.model_validate(sec) for sec in topic.sections],
        created_at=topic.created_at,
        updated_at=topic.updated_at,
    )


class TopicService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = TopicRepository(db)
        self.chapter_repo = ChapterRepository(db)

    def list_topics(self, chapter_id: int | None = None) -> list[TopicListItem]:
        if chapter_id is not None and not self.chapter_repo.get_by_id(chapter_id):
            raise NotFoundError("Chapter", chapter_id)
        return [_to_list_item(t) for t in self.repo.list_all(chapter_id=chapter_id)]

    def get_topic(self, topic_id: int) -> TopicDetail:
        topic = self.repo.get_by_id(topic_id)
        if not topic:
            raise NotFoundError("Topic", topic_id)
        return _to_detail(topic)

    def create_topic(self, chapter_id: int, title: str) -> TopicDetail:
        if not self.chapter_repo.get_by_id(chapter_id):
            raise NotFoundError("Chapter", chapter_id)
        return _to_detail(self.repo.create(chapter_id=chapter_id, title=title))

    def update_topic(self, topic_id: int, payload: TopicUpdate) -> TopicDetail:
        topic = self.repo.get_by_id(topic_id)
        if not topic:
            raise NotFoundError("Topic", topic_id)
        if payload.chapter_id is not None and not self.chapter_repo.get_by_id(payload.chapter_id):
            raise NotFoundError("Chapter", payload.chapter_id)
        updated = self.repo.update(topic, title=payload.title, chapter_id=payload.chapter_id)
        return _to_detail(updated)

    def delete_topic(self, topic_id: int) -> None:
        topic = self.repo.get_by_id(topic_id)
        if not topic:
            raise NotFoundError("Topic", topic_id)
        self.repo.delete(topic)

    def reorder_topics(self, ordered_ids: list[int]) -> list[TopicListItem]:
        existing = self.repo.list_all()
        by_id = {t.id: t for t in existing}
        if not all(tid in by_id for tid in ordered_ids):
            raise ValidationError("One or more topic IDs do not exist.")
        chapter_ids = {by_id[tid].chapter_id for tid in ordered_ids}
        if len(chapter_ids) != 1:
            raise ValidationError("All reordered topics must belong to the same chapter.")
        target_chapter_id = next(iter(chapter_ids))
        chapter_topic_ids = {t.id for t in existing if t.chapter_id == target_chapter_id}
        if set(ordered_ids) != chapter_topic_ids:
            raise ValidationError("ordered_ids must contain all topic IDs in the chapter.")
        return [_to_list_item(t) for t in self.repo.reorder(ordered_ids)]

    def save_full_topic(self, topic_id: int, payload: TopicFullUpdate) -> TopicDetail:
        topic = self.repo.get_by_id(topic_id)
        if not topic:
            raise NotFoundError("Topic", topic_id)
        if not self.chapter_repo.get_by_id(payload.chapter_id):
            raise NotFoundError("Chapter", payload.chapter_id)

        topic.title = payload.title
        if payload.chapter_id != topic.chapter_id:
            topic.chapter_id = payload.chapter_id
            topic.position = self.repo.next_position(payload.chapter_id)

        existing_by_id = {sec.id: sec for sec in topic.sections}
        kept_ids: set[int] = set()

        for position, sec_in in enumerate(payload.sections):
            lang_value = sec_in.code_language.value if sec_in.code_language is not None else None
            if sec_in.id is not None:
                existing = existing_by_id.get(sec_in.id)
                if not existing:
                    raise ValidationError(f"Section id {sec_in.id} does not belong to topic {topic_id}.")
                existing.header = sec_in.header
                existing.note_text = sec_in.note_text
                existing.code = sec_in.code
                existing.code_language = lang_value
                existing.example = sec_in.example
                existing.position = position
                kept_ids.add(existing.id)
            else:
                new_sec = Section(
                    topic_id=topic.id,
                    header=sec_in.header,
                    note_text=sec_in.note_text,
                    code=sec_in.code,
                    code_language=lang_value,
                    example=sec_in.example,
                    position=position,
                )
                self.db.add(new_sec)

        for sec in list(topic.sections):
            if sec.id not in kept_ids:
                self.db.delete(sec)

        self.db.commit()
        self.db.expire_all()
        refreshed = self.repo.get_by_id(topic_id)
        return _to_detail(refreshed)  # type: ignore[arg-type]

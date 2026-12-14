from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.chapter import Chapter
from app.models.topic import Topic


class TopicRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_all(self, chapter_id: int | None = None) -> list[Topic]:
        stmt = (
            select(Topic)
            .join(Chapter, Topic.chapter_id == Chapter.id)
            .options(selectinload(Topic.chapter), selectinload(Topic.sections))
            .order_by(Chapter.position.asc(), Topic.position.asc(), Topic.id.asc())
        )
        if chapter_id is not None:
            stmt = stmt.where(Topic.chapter_id == chapter_id)
        return list(self.db.scalars(stmt).all())

    def get_by_id(self, topic_id: int) -> Topic | None:
        stmt = (
            select(Topic)
            .where(Topic.id == topic_id)
            .options(selectinload(Topic.chapter), selectinload(Topic.sections))
        )
        return self.db.scalar(stmt)

    def next_position(self, chapter_id: int) -> int:
        max_pos = self.db.scalar(select(func.max(Topic.position)).where(Topic.chapter_id == chapter_id))
        return 0 if max_pos is None else max_pos + 1

    def create(self, chapter_id: int, title: str) -> Topic:
        topic = Topic(chapter_id=chapter_id, title=title, position=self.next_position(chapter_id))
        self.db.add(topic)
        self.db.commit()
        return self.get_by_id(topic.id)  # type: ignore[return-value]

    def update(self, topic: Topic, title: str | None = None, chapter_id: int | None = None) -> Topic:
        if title is not None:
            topic.title = title
        if chapter_id is not None and chapter_id != topic.chapter_id:
            topic.chapter_id = chapter_id
            topic.position = self.next_position(chapter_id)
        self.db.commit()
        return self.get_by_id(topic.id)  # type: ignore[return-value]

    def delete(self, topic: Topic) -> None:
        self.db.delete(topic)
        self.db.commit()

    def reorder(self, ordered_ids: list[int]) -> list[Topic]:
        topics = list(self.db.scalars(select(Topic).where(Topic.id.in_(ordered_ids))).all())
        by_id = {t.id: t for t in topics}
        for position, topic_id in enumerate(ordered_ids):
            by_id[topic_id].position = position
        self.db.commit()
        chapter_id = topics[0].chapter_id if topics else None
        return self.list_all(chapter_id=chapter_id)

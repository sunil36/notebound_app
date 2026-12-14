from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models.chapter import Chapter
from app.models.topic import Topic


class ChapterRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_all(self) -> list[Chapter]:
        stmt = (
            select(Chapter)
            .options(selectinload(Chapter.topics).selectinload(Topic.sections))
            .order_by(Chapter.position.asc(), Chapter.id.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_by_id(self, chapter_id: int) -> Chapter | None:
        stmt = (
            select(Chapter)
            .where(Chapter.id == chapter_id)
            .options(selectinload(Chapter.topics).selectinload(Topic.sections))
        )
        return self.db.scalar(stmt)

    def next_position(self) -> int:
        max_pos = self.db.scalar(select(func.max(Chapter.position)))
        return 0 if max_pos is None else max_pos + 1

    def create(self, title: str) -> Chapter:
        chapter = Chapter(title=title, position=self.next_position())
        self.db.add(chapter)
        self.db.commit()
        self.db.refresh(chapter)
        return self.get_by_id(chapter.id)  # type: ignore[return-value]

    def update(self, chapter: Chapter, title: str) -> Chapter:
        chapter.title = title
        self.db.commit()
        self.db.refresh(chapter)
        return self.get_by_id(chapter.id)  # type: ignore[return-value]

    def delete(self, chapter: Chapter) -> None:
        self.db.delete(chapter)
        self.db.commit()

    def reorder(self, ordered_ids: list[int]) -> list[Chapter]:
        chapters = list(self.db.scalars(select(Chapter).where(Chapter.id.in_(ordered_ids))).all())
        by_id = {ch.id: ch for ch in chapters}
        for position, chapter_id in enumerate(ordered_ids):
            by_id[chapter_id].position = position
        self.db.commit()
        return self.list_all()

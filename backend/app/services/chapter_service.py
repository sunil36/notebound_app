from sqlalchemy.orm import Session

from app.exceptions import NotFoundError, ValidationError
from app.models.chapter import Chapter
from app.repositories.chapter_repo import ChapterRepository
from app.schemas.chapter import ChapterSummary, ChapterTopicBrief


def _to_summary(chapter: Chapter) -> ChapterSummary:
    topics = [
        ChapterTopicBrief(
            id=topic.id,
            chapter_id=topic.chapter_id,
            title=topic.title,
            position=topic.position,
            section_count=len(topic.sections),
        )
        for topic in chapter.topics
    ]
    return ChapterSummary(
        id=chapter.id,
        title=chapter.title,
        position=chapter.position,
        topic_count=len(topics),
        topics=topics,
        created_at=chapter.created_at,
        updated_at=chapter.updated_at,
    )


class ChapterService:
    def __init__(self, db: Session) -> None:
        self.repo = ChapterRepository(db)

    def list_chapters(self) -> list[ChapterSummary]:
        return [_to_summary(ch) for ch in self.repo.list_all()]

    def get_chapter(self, chapter_id: int) -> ChapterSummary:
        chapter = self.repo.get_by_id(chapter_id)
        if not chapter:
            raise NotFoundError("Chapter", chapter_id)
        return _to_summary(chapter)

    def create_chapter(self, title: str) -> ChapterSummary:
        return _to_summary(self.repo.create(title))

    def rename_chapter(self, chapter_id: int, title: str) -> ChapterSummary:
        chapter = self.repo.get_by_id(chapter_id)
        if not chapter:
            raise NotFoundError("Chapter", chapter_id)
        return _to_summary(self.repo.update(chapter, title))

    def delete_chapter(self, chapter_id: int) -> None:
        chapter = self.repo.get_by_id(chapter_id)
        if not chapter:
            raise NotFoundError("Chapter", chapter_id)
        self.repo.delete(chapter)

    def reorder_chapters(self, ordered_ids: list[int]) -> list[ChapterSummary]:
        existing_ids = {ch.id for ch in self.repo.list_all()}
        if set(ordered_ids) != existing_ids:
            raise ValidationError("ordered_ids must contain all existing chapter IDs exactly once.")
        return [_to_summary(ch) for ch in self.repo.reorder(ordered_ids)]

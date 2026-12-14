from sqlalchemy.orm import Session

from app.repositories.chapter_repo import ChapterRepository
from app.schemas.search import MatchField, SearchMatch, SearchResponse


def _make_snippet(text: str, query: str, radius: int = 55) -> str:
    lower = text.lower()
    idx = lower.find(query.lower())
    if idx == -1:
        return text[:140].strip()
    start = max(0, idx - radius)
    end = min(len(text), idx + len(query) + radius)
    prefix = "..." if start > 0 else ""
    suffix = "..." if end < len(text) else ""
    return f"{prefix}{text[start:end].replace(chr(10), ' ').strip()}{suffix}"


class SearchService:
    def __init__(self, db: Session) -> None:
        self.chapter_repo = ChapterRepository(db)

    def search(self, query: str) -> SearchResponse:
        term = query.strip()
        if not term:
            return SearchResponse(query="", total=0, results=[])

        needle = term.lower()
        results: list[SearchMatch] = []

        for chapter in self.chapter_repo.list_all():
            if needle in chapter.title.lower():
                results.append(
                    SearchMatch(
                        chapter_id=chapter.id,
                        chapter_title=chapter.title,
                        chapter_position=chapter.position,
                        match_field="chapter",
                        snippet=_make_snippet(chapter.title, term),
                    )
                )

            for topic in chapter.topics:
                if needle in topic.title.lower():
                    results.append(
                        SearchMatch(
                            chapter_id=chapter.id,
                            chapter_title=chapter.title,
                            chapter_position=chapter.position,
                            topic_id=topic.id,
                            topic_title=topic.title,
                            match_field="topic",
                            snippet=_make_snippet(topic.title, term),
                        )
                    )

                for section in topic.sections:
                    fields: list[tuple[MatchField, str | None]] = [
                        ("header", section.header),
                        ("note", section.note_text),
                        ("code", section.code),
                        ("example", section.example),
                    ]
                    for field_name, value in fields:
                        if value and needle in value.lower():
                            results.append(
                                SearchMatch(
                                    chapter_id=chapter.id,
                                    chapter_title=chapter.title,
                                    chapter_position=chapter.position,
                                    topic_id=topic.id,
                                    topic_title=topic.title,
                                    section_id=section.id,
                                    section_header=section.header,
                                    match_field=field_name,
                                    snippet=_make_snippet(value, term),
                                )
                            )

        return SearchResponse(query=term, total=len(results), results=results)

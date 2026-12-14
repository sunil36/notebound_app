"""Idempotent seed script for Notebound sample data.

Run from backend/: python -m app.seed
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.chapter import Chapter
from app.models.section import Section
from app.models.topic import Topic

SEED_DATA = [
    {
        "title": "Python Foundations",
        "topics": [
            {
                "title": "List Comprehensions",
                "sections": [
                    {
                        "header": "Transform and filter in one line",
                        "note_text": "Use a list comprehension to build a new list from an iterable. Keep expressions short so they stay readable.",
                        "code_language": "python",
                        "code": "evens = [n * n for n in range(10) if n % 2 == 0]\nprint(evens)",
                        "example": "Input: range(10)\nOutput: [0, 4, 16, 36, 64]",
                    },
                    {
                        "header": "When to prefer a regular loop",
                        "note_text": "If you need nested conditions, error handling, or side effects, a standard for-loop is clearer to debug.",
                        "code_language": None,
                        "code": None,
                        "example": "Tip: limit comprehensions to one condition and no try/except blocks.",
                    },
                ],
            },
            {
                "title": "FastAPI Dependency Injection",
                "sections": [
                    {
                        "header": "Database session per request",
                        "note_text": "Declare Depends(get_db) in your router so SQLAlchemy opens and closes each session automatically.",
                        "code_language": "python",
                        "code": "@router.get('/chapters')\ndef list_chapters(db: Session = Depends(get_db)):\n    return ChapterService(db).list_chapters()",
                        "example": "Each request receives an isolated session that closes inside a finally block.",
                    }
                ],
            },
        ],
    },
    {
        "title": "React & TypeScript",
        "topics": [
            {
                "title": "Custom TanStack Query Hooks",
                "sections": [
                    {
                        "header": "Wrap queries with typed keys",
                        "note_text": "Keep query keys in one place so mutations invalidate exactly the affected cache entries.",
                        "code_language": "jsx",
                        "code": "export function useChapters() {\n  return useQuery({\n    queryKey: ['chapters'],\n    queryFn: api.getChapters,\n  });\n}",
                        "example": "After creating a chapter, call queryClient.invalidateQueries({ queryKey: ['chapters'] }).",
                    }
                ],
            },
            {
                "title": "Guarding Unsaved Editor State",
                "sections": [
                    {
                        "header": "Warn on browser reload",
                        "note_text": "Attach a beforeunload listener whenever the editor form has unsaved edits so users do not lose work accidentally.",
                        "code_language": "jsx",
                        "code": "useEffect(() => {\n  if (!isDirty) return;\n  const onBeforeUnload = (e) => e.preventDefault();\n  window.addEventListener('beforeunload', onBeforeUnload);\n  return () => window.removeEventListener('beforeunload', onBeforeUnload);\n}, [isDirty]);",
                        "example": None,
                    }
                ],
            },
        ],
    },
    {
        "title": "SQL & Data Modeling",
        "topics": [
            {
                "title": "Cascading Foreign Keys",
                "sections": [
                    {
                        "header": "Enable PRAGMA foreign_keys in SQLite",
                        "note_text": "SQLite ignores foreign key constraints unless you enable PRAGMA foreign_keys = ON on every connection.",
                        "code_language": "sql",
                        "code": "PRAGMA foreign_keys = ON;\n\nCREATE TABLE topics (\n  id INTEGER PRIMARY KEY,\n  chapter_id INTEGER NOT NULL,\n  title TEXT NOT NULL,\n  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE\n);",
                        "example": "Deleting a chapter automatically removes its child topics and sections.",
                    }
                ],
            }
        ],
    },
    {
        "title": "PHP Essentials",
        "topics": [
            {
                "title": "PDO Prepared Statements",
                "sections": [
                    {
                        "header": "Bind user input safely",
                        "note_text": "Always use prepared statements with bound parameters instead of interpolating variables into SQL strings.",
                        "code_language": "php",
                        "code": "$stmt = $pdo->prepare('SELECT * FROM notes WHERE chapter_id = :id');\n$stmt->execute(['id' => $chapterId]);\n$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);",
                        "example": "Protects queries against SQL injection even when input contains quotes.",
                    }
                ],
            }
        ],
    },
]


def seed_database(db: Session) -> bool:
    """Populate sample data only when the database has no chapters yet."""
    existing = db.scalar(select(Chapter.id).limit(1))
    if existing is not None:
        return False

    for ch_pos, ch_data in enumerate(SEED_DATA):
        chapter = Chapter(title=ch_data["title"], position=ch_pos)
        db.add(chapter)
        db.flush()

        for t_pos, t_data in enumerate(ch_data["topics"]):
            topic = Topic(chapter_id=chapter.id, title=t_data["title"], position=t_pos)
            db.add(topic)
            db.flush()

            for s_pos, s_data in enumerate(t_data["sections"]):
                section = Section(
                    topic_id=topic.id,
                    header=s_data["header"],
                    note_text=s_data["note_text"],
                    code=s_data["code"],
                    code_language=s_data["code_language"],
                    example=s_data["example"],
                    position=s_pos,
                )
                db.add(section)

    db.commit()
    return True


def main() -> None:
    with SessionLocal() as db:
        inserted = seed_database(db)
        print("Seeded sample data." if inserted else "Database already has chapters; skipped seeding.")


if __name__ == "__main__":
    main()

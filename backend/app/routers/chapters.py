from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.chapter import ChapterCreate, ChapterSummary, ChapterUpdate, ReorderPayload
from app.services.chapter_service import ChapterService

router = APIRouter(prefix="/chapters", tags=["chapters"])


@router.get("", response_model=list[ChapterSummary])
def list_chapters(db: Session = Depends(get_db)) -> list[ChapterSummary]:
    return ChapterService(db).list_chapters()


@router.post("", response_model=ChapterSummary, status_code=status.HTTP_201_CREATED)
def create_chapter(payload: ChapterCreate, db: Session = Depends(get_db)) -> ChapterSummary:
    return ChapterService(db).create_chapter(payload.title)


@router.put("/reorder", response_model=list[ChapterSummary])
def reorder_chapters(payload: ReorderPayload, db: Session = Depends(get_db)) -> list[ChapterSummary]:
    return ChapterService(db).reorder_chapters(payload.ordered_ids)


@router.get("/{chapter_id}", response_model=ChapterSummary)
def get_chapter(chapter_id: int, db: Session = Depends(get_db)) -> ChapterSummary:
    return ChapterService(db).get_chapter(chapter_id)


@router.patch("/{chapter_id}", response_model=ChapterSummary)
def rename_chapter(
    chapter_id: int,
    payload: ChapterUpdate,
    db: Session = Depends(get_db),
) -> ChapterSummary:
    return ChapterService(db).rename_chapter(chapter_id, payload.title)


@router.delete("/{chapter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_chapter(chapter_id: int, db: Session = Depends(get_db)) -> Response:
    ChapterService(db).delete_chapter(chapter_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

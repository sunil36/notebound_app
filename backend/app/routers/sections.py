from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.chapter import ReorderPayload
from app.schemas.section import SectionCreate, SectionRead, SectionUpdate
from app.services.section_service import SectionService

router = APIRouter(tags=["sections"])


@router.post("/topics/{topic_id}/sections", response_model=SectionRead, status_code=status.HTTP_201_CREATED)
def create_section(
    topic_id: int,
    payload: SectionCreate,
    db: Session = Depends(get_db),
) -> SectionRead:
    return SectionService(db).create_section(topic_id, payload)


@router.put("/topics/{topic_id}/sections/reorder", response_model=list[SectionRead])
def reorder_sections(
    topic_id: int,
    payload: ReorderPayload,
    db: Session = Depends(get_db),
) -> list[SectionRead]:
    return SectionService(db).reorder_sections(topic_id, payload.ordered_ids)


@router.patch("/sections/{section_id}", response_model=SectionRead)
def update_section(
    section_id: int,
    payload: SectionUpdate,
    db: Session = Depends(get_db),
) -> SectionRead:
    return SectionService(db).update_section(section_id, payload)


@router.delete("/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_section(section_id: int, db: Session = Depends(get_db)) -> Response:
    SectionService(db).delete_section(section_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

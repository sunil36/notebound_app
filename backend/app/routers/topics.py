from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.chapter import ReorderPayload
from app.schemas.topic import TopicCreate, TopicDetail, TopicFullUpdate, TopicListItem, TopicUpdate
from app.services.topic_service import TopicService

router = APIRouter(tags=["topics"])


@router.get("/topics", response_model=list[TopicListItem])
def list_topics(
    chapter_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
) -> list[TopicListItem]:
    return TopicService(db).list_topics(chapter_id=chapter_id)


@router.post("/chapters/{chapter_id}/topics", response_model=TopicDetail, status_code=status.HTTP_201_CREATED)
def create_topic(
    chapter_id: int,
    payload: TopicCreate,
    db: Session = Depends(get_db),
) -> TopicDetail:
    return TopicService(db).create_topic(chapter_id=chapter_id, title=payload.title)


@router.put("/topics/reorder", response_model=list[TopicListItem])
def reorder_topics(payload: ReorderPayload, db: Session = Depends(get_db)) -> list[TopicListItem]:
    return TopicService(db).reorder_topics(payload.ordered_ids)


@router.get("/topics/{topic_id}", response_model=TopicDetail)
def get_topic(topic_id: int, db: Session = Depends(get_db)) -> TopicDetail:
    return TopicService(db).get_topic(topic_id)


@router.patch("/topics/{topic_id}", response_model=TopicDetail)
def update_topic(
    topic_id: int,
    payload: TopicUpdate,
    db: Session = Depends(get_db),
) -> TopicDetail:
    return TopicService(db).update_topic(topic_id, payload)


@router.put("/topics/{topic_id}/full", response_model=TopicDetail)
def save_full_topic(
    topic_id: int,
    payload: TopicFullUpdate,
    db: Session = Depends(get_db),
) -> TopicDetail:
    return TopicService(db).save_full_topic(topic_id, payload)


@router.delete("/topics/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(topic_id: int, db: Session = Depends(get_db)) -> Response:
    TopicService(db).delete_topic(topic_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

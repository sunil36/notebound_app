from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.search import SearchResponse
from app.services.search_service import SearchService

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=SearchResponse)
def search_notes(
    q: str = Query(default="", max_length=200),
    db: Session = Depends(get_db),
) -> SearchResponse:
    return SearchService(db).search(q)


from fastapi import APIRouter, HTTPException

from app.schemas.learning import LearningTopic
from app.services.learning import LearningService

router = APIRouter(prefix="/api/learning", tags=["learning"])
svc = LearningService()

@router.get("", response_model=list[LearningTopic])
async def get_topics():
    return svc.get_all()

@router.get("/{topic_id}", response_model=LearningTopic)
async def get_topic(topic_id: str):
    topic = svc.get_by_id(topic_id)
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    return topic

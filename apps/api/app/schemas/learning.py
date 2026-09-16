
from pydantic import BaseModel


class LearningTopic(BaseModel):
    id: str
    title: str
    description: str
    content: str
    category: str
    relatedComponentTypes: list[str]
    advantages: list[str]
    disadvantages: list[str]
    failureModes: list[str]
    exampleArchitectureId: str | None = None

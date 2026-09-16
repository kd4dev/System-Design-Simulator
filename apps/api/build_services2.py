import os

base_dir = "/Users/kedar/Downloads/studyy/Development/System-Design-Simulator/apps/api"

files = {
    "app/services/learning.py": """from typing import List, Optional
from app.schemas.learning import LearningTopic

TOPICS = [
    LearningTopic(
        id="load-balancer",
        title="Load Balancer",
        description="Distributes incoming network traffic across multiple servers to ensure no single server bears too much demand.",
        content="A load balancer acts as the traffic cop sitting in front of your servers and routing client requests across all servers capable of fulfilling those requests in a manner that maximizes speed and capacity utilization.",
        category="Networking",
        relatedComponentTypes=["load_balancer", "api_gateway"],
        advantages=["Increases availability and reliability", "Allows for horizontal scaling"],
        disadvantages=["Can be a single point of failure if not configured redundantly", "Adds some latency"],
        failureModes=["Load balancer crashes", "Misconfiguration sending traffic to dead nodes"]
    ),
    LearningTopic(
        id="redis",
        title="Redis / Caching",
        description="In-memory data structure store, used as a database, cache, and message broker.",
        content="Caching reduces the time it takes to access data by storing a copy of it in a faster medium (like RAM). Redis is a popular implementation.",
        category="Storage",
        relatedComponentTypes=["cache"],
        advantages=["Extremely fast reads", "Reduces load on primary database"],
        disadvantages=["Data loss if memory fails and not persisted", "Cache invalidation is hard"],
        failureModes=["Cache stampede", "OOM (Out of Memory)"]
    ),
    LearningTopic(
        id="kafka",
        title="Message Queues (Kafka)",
        description="Distributed event streaming platform.",
        content="Decouples producers of data from consumers, allowing asynchronous processing and buffering of bursts in traffic.",
        category="Messaging",
        relatedComponentTypes=["queue"],
        advantages=["Asynchronous processing", "System decoupling", "Handles traffic spikes"],
        disadvantages=["Adds complexity", "Eventual consistency"],
        failureModes=["Queue backup (consumers too slow)", "Message loss (if not persisted)"]
    ),
    LearningTopic(
        id="database",
        title="Relational Databases",
        description="Structured data storage using SQL.",
        content="Stores relational data with ACID properties ensuring consistency and reliability of transactions.",
        category="Storage",
        relatedComponentTypes=["database"],
        advantages=["ACID compliance", "Complex queries"],
        disadvantages=["Hard to scale horizontally", "Schema migrations can be difficult"],
        failureModes=["Connection pool exhaustion", "Deadlocks", "Slow queries"]
    )
]

class LearningService:
    def get_all(self) -> List[LearningTopic]:
        return TOPICS
        
    def get_by_id(self, topic_id: str) -> Optional[LearningTopic]:
        for t in TOPICS:
            if t.id == topic_id:
                return t
        return None
""",

    "app/services/templates.py": """from typing import List, Optional
import uuid
from datetime import datetime, timezone
from app.schemas.template import TemplateResponse

TEMPLATES = [
    TemplateResponse(
        id=str(uuid.uuid4()),
        name="Video Streaming Platform",
        description="A Netflix-like architecture with CDN, API Gateway, and microservices.",
        category="Streaming",
        architecture={
            "nodes": [
                {"id": "client", "type": "client", "label": "Users", "position": {"x": 100, "y": 100}},
                {"id": "cdn", "type": "cdn", "label": "CDN", "position": {"x": 300, "y": 100}},
                {"id": "api", "type": "gateway", "label": "API Gateway", "position": {"x": 500, "y": 100}},
                {"id": "video_svc", "type": "service", "label": "Video Service", "position": {"x": 700, "y": 100}},
                {"id": "db", "type": "database", "label": "PostgreSQL", "position": {"x": 900, "y": 50}},
                {"id": "cache", "type": "cache", "label": "Redis", "position": {"x": 900, "y": 150}}
            ],
            "edges": [
                {"id": "e1", "source": "client", "target": "cdn"},
                {"id": "e2", "source": "cdn", "target": "api"},
                {"id": "e3", "source": "api", "target": "video_svc"},
                {"id": "e4", "source": "video_svc", "target": "cache"},
                {"id": "e5", "source": "video_svc", "target": "db"}
            ]
        },
        created_at=datetime.now(timezone.utc)
    ),
    TemplateResponse(
        id=str(uuid.uuid4()),
        name="Ride Sharing Platform",
        description="Uber-like architecture with multiple services and queuing.",
        category="Mobility",
        architecture={
            "nodes": [
                {"id": "client", "type": "client", "label": "Riders", "position": {"x": 100, "y": 100}},
                {"id": "api", "type": "gateway", "label": "Gateway", "position": {"x": 300, "y": 100}},
                {"id": "ride_svc", "type": "service", "label": "Ride Service", "position": {"x": 500, "y": 50}},
                {"id": "loc_svc", "type": "service", "label": "Location Service", "position": {"x": 500, "y": 150}},
                {"id": "queue", "type": "queue", "label": "Kafka", "position": {"x": 700, "y": 100}}
            ],
            "edges": [
                {"id": "e1", "source": "client", "target": "api"},
                {"id": "e2", "source": "api", "target": "ride_svc"},
                {"id": "e3", "source": "api", "target": "loc_svc"},
                {"id": "e4", "source": "ride_svc", "target": "queue"},
                {"id": "e5", "source": "loc_svc", "target": "queue"}
            ]
        },
        created_at=datetime.now(timezone.utc)
    )
]

class TemplateService:
    def get_all(self) -> List[TemplateResponse]:
        return TEMPLATES
        
    def get_by_id(self, tmpl_id: str) -> Optional[TemplateResponse]:
        for t in TEMPLATES:
            if t.id == tmpl_id:
                return t
        return None
"""
}

for path, content in files.items():
    full_path = os.path.join(base_dir, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
print("Learning and Templates services created")

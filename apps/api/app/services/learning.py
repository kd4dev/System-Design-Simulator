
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
    def get_all(self) -> list[LearningTopic]:
        return TOPICS
        
    def get_by_id(self, topic_id: str) -> LearningTopic | None:
        for t in TOPICS:
            if t.id == topic_id:
                return t
        return None

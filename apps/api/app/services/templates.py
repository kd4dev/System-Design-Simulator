from datetime import UTC, datetime

from app.schemas.template import TemplateResponse


# Common base node defaults
def create_node(id, type, label, x, y, config=None):
    if config is None:
        config = {}
    return {
        "id": id,
        "type": type,
        "label": label,
        "position": {"x": x, "y": y},
        "config": config
    }

def create_edge(source, target):
    return {
        "id": f"edge-{source}-{target}",
        "source": source,
        "target": target
    }

base_settings = {
    "trafficPattern": {"type": "constant", "rate": 1000},
    "requestsPerSecond": 1000,
    "duration": 60
}

TEMPLATES = [
    TemplateResponse(
        id="tmpl-video-streaming",
        name="Video Streaming Platform",
        description="A Netflix-like architecture with CDN, API Gateway, and microservices.",
        category="Streaming",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Users", 100, 200),
                create_node("cdn", "cdn", "CDN", 300, 200, {"cacheHitRatio": 80}),
                create_node("api", "api-gateway", "API Gateway", 500, 200),
                create_node("video_svc", "microservice", "Video Service", 700, 200, {"replicas": 3, "capacity": 2000}),
                create_node("db", "postgresql", "PostgreSQL", 900, 100, {"replication": True}),
                create_node("cache", "redis", "Redis", 900, 300)
            ],
            "edges": [
                create_edge("client", "cdn"),
                create_edge("cdn", "api"),
                create_edge("api", "video_svc"),
                create_edge("video_svc", "cache"),
                create_edge("video_svc", "db")
            ]
        },
        created_at=datetime.now(UTC)
    ),
    TemplateResponse(
        id="tmpl-ride-sharing",
        name="Ride Sharing Platform",
        description="Uber-like architecture with multiple services and queuing.",
        category="Mobility",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Riders", 100, 200),
                create_node("api", "api-gateway", "Gateway", 300, 200),
                create_node("ride_svc", "microservice", "Ride Service", 500, 100, {"replicas": 2}),
                create_node("loc_svc", "microservice", "Location Service", 500, 300, {"replicas": 3}),
                create_node("queue", "kafka", "Kafka", 700, 200, {"partitions": 6}),
                create_node("db", "postgresql", "PostgreSQL", 900, 100),
                create_node("cache", "redis", "Redis", 900, 300)
            ],
            "edges": [
                create_edge("client", "api"),
                create_edge("api", "ride_svc"),
                create_edge("api", "loc_svc"),
                create_edge("ride_svc", "queue"),
                create_edge("loc_svc", "queue"),
                create_edge("ride_svc", "db"),
                create_edge("loc_svc", "cache")
            ]
        },
        created_at=datetime.now(UTC)
    ),
    TemplateResponse(
        id="tmpl-messaging",
        name="Messaging Platform",
        description="WhatsApp-like chat application.",
        category="Communication",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Clients", 100, 200),
                create_node("api", "api-gateway", "API Gateway", 300, 200),
                create_node("lb", "load-balancer", "Load Balancer", 500, 200),
                create_node("msg_svc", "microservice", "Message Service", 700, 100, {"replicas": 4}),
                create_node("notif_svc", "microservice", "Notification Service", 700, 300, {"replicas": 2}),
                create_node("kafka", "kafka", "Event Bus", 900, 200),
                create_node("redis", "redis", "Cache/Sessions", 1100, 100),
                create_node("db", "postgresql", "Messages DB", 1100, 300)
            ],
            "edges": [
                create_edge("client", "api"),
                create_edge("api", "lb"),
                create_edge("lb", "msg_svc"),
                create_edge("lb", "notif_svc"),
                create_edge("msg_svc", "kafka"),
                create_edge("notif_svc", "kafka"),
                create_edge("kafka", "redis"),
                create_edge("kafka", "db"),
                create_edge("msg_svc", "redis")
            ]
        },
        created_at=datetime.now(UTC)
    ),
    TemplateResponse(
        id="tmpl-social-media",
        name="Social Media Platform",
        description="Instagram-like feed and media sharing.",
        category="Social",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Users", 100, 250),
                create_node("cdn", "cdn", "CDN", 300, 250),
                create_node("api", "api-gateway", "API Gateway", 500, 250),
                create_node("lb", "load-balancer", "LB", 700, 250),
                create_node("user_svc", "microservice", "User Service", 900, 100),
                create_node("feed_svc", "microservice", "Feed Service", 900, 250),
                create_node("media_svc", "microservice", "Media Service", 900, 400),
                create_node("redis", "redis", "Feed Cache", 1100, 150),
                create_node("db", "postgresql", "User/Meta DB", 1100, 250),
                create_node("s3", "object-storage", "Media Storage", 1100, 400)
            ],
            "edges": [
                create_edge("client", "cdn"),
                create_edge("cdn", "api"),
                create_edge("api", "lb"),
                create_edge("lb", "user_svc"),
                create_edge("lb", "feed_svc"),
                create_edge("lb", "media_svc"),
                create_edge("feed_svc", "redis"),
                create_edge("feed_svc", "db"),
                create_edge("user_svc", "db"),
                create_edge("media_svc", "s3"),
                create_edge("media_svc", "db")
            ]
        },
        created_at=datetime.now(UTC)
    ),
    TemplateResponse(
        id="tmpl-ecommerce",
        name="E-Commerce Platform",
        description="Amazon-like retail and order processing.",
        category="Retail",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Shoppers", 100, 250),
                create_node("cdn", "cdn", "CDN", 300, 250),
                create_node("api", "api-gateway", "Gateway", 500, 250),
                create_node("lb", "load-balancer", "LB", 700, 250),
                create_node("prod_svc", "microservice", "Product Service", 900, 100),
                create_node("order_svc", "microservice", "Order Service", 900, 250),
                create_node("pay_svc", "microservice", "Payment Service", 900, 400),
                create_node("redis", "redis", "Cart Cache", 1100, 100),
                create_node("kafka", "kafka", "Order Events", 1100, 250),
                create_node("db", "postgresql", "Orders DB", 1100, 400)
            ],
            "edges": [
                create_edge("client", "cdn"),
                create_edge("cdn", "api"),
                create_edge("api", "lb"),
                create_edge("lb", "prod_svc"),
                create_edge("lb", "order_svc"),
                create_edge("lb", "pay_svc"),
                create_edge("prod_svc", "redis"),
                create_edge("order_svc", "kafka"),
                create_edge("order_svc", "db"),
                create_edge("pay_svc", "kafka")
            ]
        },
        created_at=datetime.now(UTC)
    ),
    TemplateResponse(
        id="tmpl-video-platform",
        name="Video Platform",
        description="YouTube-like video uploading and streaming.",
        category="Media",
        architecture={
            "schemaVersion": "1.0",
            "settings": base_settings,
            "nodes": [
                create_node("client", "client", "Users", 100, 250),
                create_node("cdn", "cdn", "CDN", 300, 250),
                create_node("api", "api-gateway", "Gateway", 500, 250),
                create_node("lb", "load-balancer", "LB", 700, 250),
                create_node("upload_svc", "microservice", "Upload Service", 900, 100),
                create_node("stream_svc", "microservice", "Stream Service", 900, 250),
                create_node("worker", "worker", "Transcode Worker", 900, 400),
                create_node("kafka", "kafka", "Job Queue", 1100, 150),
                create_node("s3", "object-storage", "Video Storage", 1100, 250),
                create_node("db", "postgresql", "Metadata DB", 1100, 350),
                create_node("redis", "redis", "Cache", 1100, 450)
            ],
            "edges": [
                create_edge("client", "cdn"),
                create_edge("cdn", "api"),
                create_edge("api", "lb"),
                create_edge("lb", "upload_svc"),
                create_edge("lb", "stream_svc"),
                create_edge("upload_svc", "s3"),
                create_edge("upload_svc", "kafka"),
                create_edge("upload_svc", "db"),
                create_edge("kafka", "worker"),
                create_edge("worker", "s3"),
                create_edge("worker", "db"),
                create_edge("stream_svc", "s3"),
                create_edge("stream_svc", "redis")
            ]
        },
        created_at=datetime.now(UTC)
    )
]

class TemplateService:
    def get_all(self) -> list[TemplateResponse]:
        return TEMPLATES
        
    def get_by_id(self, tmpl_id: str) -> TemplateResponse | None:
        for t in TEMPLATES:
            if t.id == tmpl_id:
                return t
        return None

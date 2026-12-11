from datetime import UTC, datetime

from app.schemas.template import TemplateResponse

TEMPLATES = [
    TemplateResponse(
        id="tmpl-ecommerce-api",
        name="E-Commerce API System",
        description="A complete e-commerce backend with load balancing, API servers, write-through Redis cache, and PostgreSQL. Ready to simulate traffic and identify bottlenecks.",
        category="Web Application",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Web Clients",
                    "position": {"x": 80, "y": 240},
                    "config": {"requestsPerSecond": 5000, "trafficPattern": "constant", "duration": 30},
                },
                {
                    "id": "lb-1",
                    "type": "load-balancer",
                    "label": "Load Balancer",
                    "position": {"x": 320, "y": 240},
                    "config": {
                        "algorithm": "round-robin",
                        "maxConnections": 25000,
                        "healthCheckInterval": 30,
                    },
                },
                {
                    "id": "api-1",
                    "type": "microservice",
                    "label": "API Server",
                    "position": {"x": 560, "y": 240},
                    "config": {
                        "instances": 3,
                        "replicas": 3,
                        "requestsPerSecCapacity": 5000,
                        "avgProcessingTime": 20,
                        "failureRate": 0.001,
                    },
                },
                {
                    "id": "cache-1",
                    "type": "redis",
                    "label": "Cache (Redis)",
                    "position": {"x": 820, "y": 240},
                    "config": {
                        "memory": 4096,
                        "hitRate": 0.80,
                        "readCapacity": 50000,
                        "writeCapacity": 25000,
                        "latency": 2,
                    },
                },
                {
                    "id": "db-1",
                    "type": "postgresql",
                    "label": "PostgreSQL Database",
                    "position": {"x": 1080, "y": 240},
                    "config": {
                        "readCapacity": 8000,
                        "writeCapacity": 4000,
                        "connectionLimit": 100,
                        "baseLatency": 5,
                        "replication": 1,
                    },
                },
            ],
            "edges": [
                {"id": "e-client-lb", "source": "client-1", "target": "lb-1"},
                {"id": "e-lb-api", "source": "lb-1", "target": "api-1"},
                {"id": "e-api-cache", "source": "api-1", "target": "cache-1"},
                {"id": "e-cache-db", "source": "cache-1", "target": "db-1"},
            ],
            "settings": {
                "trafficPattern": {"type": "constant", "rate": 5000},
                "duration": 30,
                "timeStep": 0.1,
                "seed": 42,
            },
        },
        created_at=datetime.now(UTC),
    ),
    TemplateResponse(
        id="tmpl-url-shortener",
        name="High-Read URL Shortener",
        description="Read-heavy redirect service with DNS, global CDN edge caching, API Gateway, Redis cache, and replicated PostgreSQL.",
        category="High Scale",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Global Users",
                    "position": {"x": 60, "y": 220},
                    "config": {"requestsPerSecond": 15000, "trafficPattern": "constant", "duration": 45},
                },
                {
                    "id": "dns-1",
                    "type": "dns",
                    "label": "Route 53 DNS",
                    "position": {"x": 280, "y": 220},
                    "config": {"lookupLatency": 2.0, "capacity": 100000, "failureRate": 0.0001},
                },
                {
                    "id": "cdn-1",
                    "type": "cdn",
                    "label": "Edge CDN",
                    "position": {"x": 500, "y": 220},
                    "config": {"cacheHitRate": 0.85, "edgeLocations": 60, "latency": 2.0},
                },
                {
                    "id": "svc-1",
                    "type": "microservice",
                    "label": "Redirect Service",
                    "position": {"x": 740, "y": 220},
                    "config": {"instances": 3, "requestsPerSecCapacity": 2500, "avgProcessingTime": 10, "failureRate": 0.001},
                },
                {
                    "id": "redis-1",
                    "type": "redis",
                    "label": "Hot URL Cache",
                    "position": {"x": 980, "y": 220},
                    "config": {"hitRate": 0.90, "readCapacity": 60000, "writeCapacity": 20000, "latency": 1.0, "memory": 8192},
                },
                {
                    "id": "db-1",
                    "type": "postgresql",
                    "label": "URL Store",
                    "position": {"x": 1220, "y": 220},
                    "config": {"readCapacity": 10000, "writeCapacity": 3000, "baseLatency": 6.0, "connectionLimit": 120, "replication": 2},
                },
            ],
            "edges": [
                {"id": "e1", "source": "client-1", "target": "dns-1"},
                {"id": "e2", "source": "dns-1", "target": "cdn-1"},
                {"id": "e3", "source": "cdn-1", "target": "svc-1"},
                {"id": "e4", "source": "svc-1", "target": "redis-1"},
                {"id": "e5", "source": "redis-1", "target": "db-1"},
            ],
            "settings": {
                "trafficPattern": {"type": "constant", "rate": 15000},
                "duration": 45,
                "timeStep": 0.1,
                "seed": 42,
            },
        },
        created_at=datetime.now(UTC),
    ),
    TemplateResponse(
        id="tmpl-event-pipeline",
        name="Event-Driven Order Pipeline",
        description="Resilient asynchronous order ingestion using API Gateway, Token-Bucket Rate Limiter, Kafka stream, background workers, PostgreSQL, and Notification dispatch.",
        category="Event-Driven",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Checkout Clients",
                    "position": {"x": 60, "y": 240},
                    "config": {"requestsPerSecond": 4000, "trafficPattern": "burst", "duration": 60},
                },
                {
                    "id": "gw-1",
                    "type": "api-gateway",
                    "label": "API Gateway",
                    "position": {"x": 280, "y": 240},
                    "config": {"rateLimitPerSecond": 12000, "authEnabled": True, "loggingEnabled": True},
                },
                {
                    "id": "rl-1",
                    "type": "rate-limiter",
                    "label": "Token Bucket",
                    "position": {"x": 500, "y": 240},
                    "config": {"rateLimitPerSecond": 5000, "burstCapacity": 2000, "baseLatency": 1.0},
                },
                {
                    "id": "kafka-1",
                    "type": "kafka",
                    "label": "Orders Kafka Stream",
                    "position": {"x": 730, "y": 240},
                    "config": {"consumerRate": 8000, "queueCapacity": 100000, "processingLatency": 3.0},
                },
                {
                    "id": "worker-1",
                    "type": "worker",
                    "label": "Order Workers",
                    "position": {"x": 960, "y": 240},
                    "config": {"instances": 4, "requestsPerSecCapacity": 1500, "avgProcessingTime": 30},
                },
                {
                    "id": "db-1",
                    "type": "postgresql",
                    "label": "Orders DB",
                    "position": {"x": 1200, "y": 140},
                    "config": {"readCapacity": 6000, "writeCapacity": 4000, "baseLatency": 8.0, "connectionLimit": 150, "replication": 1},
                },
                {
                    "id": "notif-1",
                    "type": "notification",
                    "label": "Email / Push Service",
                    "position": {"x": 1200, "y": 340},
                    "config": {"deliveryThroughput": 4000, "providerLatency": 25.0},
                },
            ],
            "edges": [
                {"id": "e1", "source": "client-1", "target": "gw-1"},
                {"id": "e2", "source": "gw-1", "target": "rl-1"},
                {"id": "e3", "source": "rl-1", "target": "kafka-1"},
                {"id": "e4", "source": "kafka-1", "target": "worker-1"},
                {"id": "e5", "source": "worker-1", "target": "db-1", "config": {"trafficPercentage": 70}},
                {"id": "e6", "source": "worker-1", "target": "notif-1", "config": {"trafficPercentage": 30}},
            ],
            "settings": {
                "trafficPattern": {"type": "burst", "base_rate": 2000, "burst_rate": 6500, "burst_duration": 8, "burst_interval": 25},
                "duration": 60,
                "timeStep": 0.1,
                "seed": 42,
            },
        },
        created_at=datetime.now(UTC),
    ),
    TemplateResponse(
        id="tmpl-video-streaming",
        name="Media Streaming & Search",
        description="Video metadata and segment delivery architecture with Edge CDN, Load Balancer, Streaming API, Object Storage, and Elasticsearch catalog search.",
        category="Media & Content",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Viewers",
                    "position": {"x": 60, "y": 240},
                    "config": {"requestsPerSecond": 8000, "trafficPattern": "ramp", "duration": 60},
                },
                {
                    "id": "cdn-1",
                    "type": "cdn",
                    "label": "Media Edge CDN",
                    "position": {"x": 300, "y": 240},
                    "config": {"cacheHitRate": 0.88, "edgeLocations": 80, "latency": 1.5},
                },
                {
                    "id": "lb-1",
                    "type": "load-balancer",
                    "label": "Ingress LB",
                    "position": {"x": 540, "y": 240},
                    "config": {"algorithm": "least-connections", "maxConnections": 30000},
                },
                {
                    "id": "api-1",
                    "type": "microservice",
                    "label": "Catalog & Stream API",
                    "position": {"x": 780, "y": 240},
                    "config": {"instances": 3, "requestsPerSecCapacity": 2000, "avgProcessingTime": 18},
                },
                {
                    "id": "s3-1",
                    "type": "object-storage",
                    "label": "Video Blob Store",
                    "position": {"x": 1040, "y": 140},
                    "config": {"readCapacity": 10000, "writeCapacity": 3000, "latency": 22.0},
                },
                {
                    "id": "es-1",
                    "type": "elasticsearch",
                    "label": "Search Index",
                    "position": {"x": 1040, "y": 340},
                    "config": {"shards": 6, "queryThroughput": 800, "indexLatency": 12.0},
                },
            ],
            "edges": [
                {"id": "e1", "source": "client-1", "target": "cdn-1"},
                {"id": "e2", "source": "cdn-1", "target": "lb-1"},
                {"id": "e3", "source": "lb-1", "target": "api-1"},
                {"id": "e4", "source": "api-1", "target": "s3-1", "config": {"trafficPercentage": 60}},
                {"id": "e5", "source": "api-1", "target": "es-1", "config": {"trafficPercentage": 40}},
            ],
            "settings": {
                "trafficPattern": {"type": "ramp", "start_rate": 1000, "end_rate": 10000},
                "duration": 60,
                "timeStep": 0.1,
                "seed": 42,
            },
        },
        created_at=datetime.now(UTC),
    ),
    TemplateResponse(
        id="tmpl-serverless-auth",
        name="Serverless Auth & Payment API",
        description="Zero-server API using API Gateway, Auth Service, Circuit Breaker protection, Lambda compute, MongoDB Atlas, and an external payment gateway.",
        category="Serverless",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Mobile Apps",
                    "position": {"x": 60, "y": 240},
                    "config": {"requestsPerSecond": 2500, "trafficPattern": "spike", "duration": 60},
                },
                {
                    "id": "gw-1",
                    "type": "api-gateway",
                    "label": "API Gateway",
                    "position": {"x": 280, "y": 240},
                    "config": {"rateLimitPerSecond": 15000, "authEnabled": True, "loggingEnabled": True},
                },
                {
                    "id": "auth-1",
                    "type": "auth-service",
                    "label": "Auth / JWT Service",
                    "position": {"x": 500, "y": 240},
                    "config": {"tokenCapacity": 8000, "keyCacheHitRate": 0.92, "baseLatency": 6.0},
                },
                {
                    "id": "lambda-1",
                    "type": "lambda",
                    "label": "Payment Lambda",
                    "position": {"x": 740, "y": 240},
                    "config": {"concurrencyLimit": 500, "memory": 512, "avgProcessingTime": 40.0, "coldStartLatency": 200.0},
                },
                {
                    "id": "cb-1",
                    "type": "circuit-breaker",
                    "label": "Circuit Breaker",
                    "position": {"x": 980, "y": 140},
                    "config": {"maxThroughput": 3000, "failureThreshold": 0.35, "recoveryTimeout": 10},
                },
                {
                    "id": "ext-1",
                    "type": "external-api",
                    "label": "Stripe / Payment API",
                    "position": {"x": 1220, "y": 140},
                    "config": {"capacity": 2000, "latency": 95.0, "errorRate": 0.01},
                },
                {
                    "id": "mongo-1",
                    "type": "mongodb",
                    "label": "MongoDB Atlas",
                    "position": {"x": 1040, "y": 340},
                    "config": {"readCapacity": 12000, "writeCapacity": 5000, "baseLatency": 5.0, "connectionLimit": 200, "replication": 2},
                },
            ],
            "edges": [
                {"id": "e1", "source": "client-1", "target": "gw-1"},
                {"id": "e2", "source": "gw-1", "target": "auth-1"},
                {"id": "e3", "source": "auth-1", "target": "lambda-1"},
                {"id": "e4", "source": "lambda-1", "target": "cb-1", "config": {"trafficPercentage": 40}},
                {"id": "e5", "source": "cb-1", "target": "ext-1"},
                {"id": "e6", "source": "lambda-1", "target": "mongo-1", "config": {"trafficPercentage": 60}},
            ],
            "settings": {
                "trafficPattern": {"type": "spike", "base_rate": 1500, "spike_rate": 5500, "spike_at": 30},
                "duration": 60,
                "timeStep": 0.1,
                "seed": 42,
            },
        },
        created_at=datetime.now(UTC),
    ),
]


class TemplateService:
    def get_all(self) -> list[TemplateResponse]:
        return TEMPLATES

    def get_by_id(self, tmpl_id: str) -> TemplateResponse | None:
        for t in TEMPLATES:
            if t.id == tmpl_id:
                return t
        return None

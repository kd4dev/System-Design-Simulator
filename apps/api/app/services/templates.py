from datetime import UTC, datetime

from app.schemas.template import TemplateResponse


TEMPLATES = [
    TemplateResponse(
        id="tmpl-ecommerce-api",
        name="E-Commerce API System",
        description="A complete e-commerce backend with load balancing, API servers, caching, and database. Ready to simulate traffic and identify bottlenecks.",
        category="Web Application",
        architecture={
            "schemaVersion": "1.0",
            "nodes": [
                {
                    "id": "client-1",
                    "type": "client",
                    "label": "Web Clients",
                    "position": {"x": 100, "y": 250},
                    "config": {"type": "browser"},
                },
                {
                    "id": "lb-1",
                    "type": "load-balancer",
                    "label": "Load Balancer",
                    "position": {"x": 350, "y": 250},
                    "config": {
                        "algorithm": "round-robin",
                        "maxConnections": 20000,
                        "healthCheckInterval": 30,
                    },
                },
                {
                    "id": "api-1",
                    "type": "microservice",
                    "label": "API Server",
                    "position": {"x": 600, "y": 250},
                    "config": {
                        "instances": 3,
                        "replicas": 3,
                        "cpuPerInstance": 2,
                        "memory": 4096,
                        "requestsPerSecCapacity": 5000,
                        "avgProcessingTime": 20,
                        "failureRate": 0.001,
                    },
                },
                {
                    "id": "cache-1",
                    "type": "redis",
                    "label": "Cache (Redis)",
                    "position": {"x": 850, "y": 120},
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
                    "position": {"x": 850, "y": 380},
                    "config": {
                        "readCapacity": 8000,
                        "writeCapacity": 4000,
                        "connectionLimit": 100,
                        "baseLatency": 5,
                        "replication": False,
                    },
                },
            ],
            "edges": [
                {"id": "e-client-lb", "source": "client-1", "target": "lb-1"},
                {"id": "e-lb-api", "source": "lb-1", "target": "api-1"},
                {"id": "e-api-cache", "source": "api-1", "target": "cache-1"},
                {"id": "e-api-db", "source": "api-1", "target": "db-1"},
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
]


class TemplateService:
    def get_all(self) -> list[TemplateResponse]:
        return TEMPLATES

    def get_by_id(self, tmpl_id: str) -> TemplateResponse | None:
        for t in TEMPLATES:
            if t.id == tmpl_id:
                return t
        return None

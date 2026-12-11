from typing import Any, ClassVar

from app.cost.providers.base import CatalogCostProvider

GCP_PRICING = {
    "compute": {
        "small": {"name": "e2-small", "monthly": 13.80},
        "medium": {"name": "e2-medium", "monthly": 27.60},
        "large": {"name": "n2-standard-2", "monthly": 71.00},
        "xlarge": {"name": "n2-standard-4", "monthly": 142.00},
    },
    "database": {
        "small": {"name": "db-custom-2-4096", "monthly": 52.00},
        "medium": {"name": "db-custom-4-16384", "monthly": 182.00},
        "large": {"name": "db-custom-8-32768", "monthly": 364.00},
    },
    "cache": {
        "small": {"name": "Memorystore M1 (1GB)", "monthly": 35.77},
        "medium": {"name": "Memorystore M2 (5GB)", "monthly": 124.10},
        "large": {"name": "Memorystore M3 (15GB)", "monthly": 295.65},
    },
    "load_balancer": {"monthly": 18.25},
    "api_gateway": {"monthly": 3.00, "per_million_requests": 3.00},
    "cdn": {"per_gb": 0.08},
    "object_storage": {"per_gb": 0.020, "base_monthly": 0.40},
    "kafka": {"per_broker_monthly": 148.00},
    "message_queue": {"per_million_messages": 0.40},
    "rate_limiter": {"monthly": 6.00},
    "serverless": {"base_monthly": 8.00},
    "search": {"per_node_monthly": 90.00},
    "auth_service": {"monthly": 45.00},
    "notification": {"monthly": 10.00},
    "dns": {"monthly": 1.20},
}


class GCPCostProvider(CatalogCostProvider):
    provider_name: ClassVar[str] = "GCP"
    disclaimer: ClassVar[str] = (
        "Approximate pricing for Google Cloud (us-central1). Actual costs depend on region, "
        "committed use discounts, and network egress."
    )
    pricing: ClassVar[dict[str, Any]] = GCP_PRICING
    service_labels: ClassVar[dict[str, str]] = {
        "compute": "Compute Engine VM(s)",
        "sql_db": "Cloud SQL",
        "nosql_db": "Firestore / MongoDB Atlas",
        "cache": "Memorystore (Redis)",
        "load_balancer": "Cloud Load Balancing",
        "api_gateway": "GCP API Gateway",
        "cdn": "Cloud CDN",
        "object_storage": "Cloud Storage",
        "kafka": "Managed Service for Apache Kafka",
        "message_queue": "Cloud Pub/Sub",
        "rate_limiter": "Cloud Armor Policy",
        "serverless": "Cloud Run Functions",
        "search": "Elastic Cloud on GCP",
        "auth_service": "Identity Platform",
        "notification": "Cloud Pub/Sub + Mail",
        "dns": "Cloud DNS",
    }

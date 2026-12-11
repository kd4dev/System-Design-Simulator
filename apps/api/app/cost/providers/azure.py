from typing import Any, ClassVar

from app.cost.providers.base import CatalogCostProvider

AZURE_PRICING = {
    "compute": {
        "small": {"name": "B2s", "monthly": 16.50},
        "medium": {"name": "D2s v5", "monthly": 38.00},
        "large": {"name": "D4s v5", "monthly": 76.00},
        "xlarge": {"name": "D8s v5", "monthly": 152.00},
    },
    "database": {
        "small": {"name": "GP_Gen5_2", "monthly": 56.00},
        "medium": {"name": "MO_Gen5_4", "monthly": 190.00},
        "large": {"name": "MO_Gen5_8", "monthly": 380.00},
    },
    "cache": {
        "small": {"name": "Basic C1 (1GB)", "monthly": 28.00},
        "medium": {"name": "Standard C2 (2.5GB)", "monthly": 68.00},
        "large": {"name": "Premium P1 (6GB)", "monthly": 165.00},
    },
    "load_balancer": {"monthly": 21.00},
    "api_gateway": {"monthly": 4.20, "per_million_requests": 3.50},
    "cdn": {"per_gb": 0.081},
    "object_storage": {"per_gb": 0.021, "base_monthly": 0.45},
    "kafka": {"per_broker_monthly": 155.00},
    "message_queue": {"per_million_messages": 0.40},
    "rate_limiter": {"monthly": 5.50},
    "serverless": {"base_monthly": 9.50},
    "search": {"per_node_monthly": 98.00},
    "auth_service": {"monthly": 48.00},
    "notification": {"monthly": 11.00},
    "dns": {"monthly": 1.30},
}


class AzureCostProvider(CatalogCostProvider):
    provider_name: ClassVar[str] = "Azure"
    disclaimer: ClassVar[str] = (
        "Approximate pricing for Azure East US. Actual costs depend on region, "
        "reservations, and bandwidth tiers."
    )
    pricing: ClassVar[dict[str, Any]] = AZURE_PRICING
    service_labels: ClassVar[dict[str, str]] = {
        "compute": "Azure VM(s)",
        "sql_db": "Azure Database",
        "nosql_db": "Azure Cosmos DB",
        "cache": "Azure Cache for Redis",
        "load_balancer": "Azure Application Gateway",
        "api_gateway": "Azure API Management",
        "cdn": "Azure Front Door CDN",
        "object_storage": "Azure Blob Storage",
        "kafka": "Azure Event Hubs (Kafka)",
        "message_queue": "Azure Service Bus / Queue",
        "rate_limiter": "Azure WAF Policy",
        "serverless": "Azure Functions",
        "search": "Azure AI Search",
        "auth_service": "Microsoft Entra External ID",
        "notification": "Azure Notification Hubs",
        "dns": "Azure DNS",
    }

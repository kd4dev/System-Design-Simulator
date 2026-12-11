from typing import Any, ClassVar

from app.cost.providers.base import CatalogCostProvider

AWS_PRICING = {
    "compute": {
        "small": {"name": "t3.small", "monthly": 15.0},
        "medium": {"name": "t3.medium", "monthly": 35.0},
        "large": {"name": "t3.large", "monthly": 70.0},
        "xlarge": {"name": "t3.xlarge", "monthly": 140.0},
    },
    "database": {
        "small": {"name": "db.t3.medium", "monthly": 49.93},
        "medium": {"name": "db.r5.large", "monthly": 175.20},
        "large": {"name": "db.r5.xlarge", "monthly": 350.40},
    },
    "cache": {
        "small": {"name": "cache.t3.small", "monthly": 24.82},
        "medium": {"name": "cache.t3.medium", "monthly": 49.64},
        "large": {"name": "cache.r5.large", "monthly": 131.40},
    },
    "load_balancer": {"monthly": 22.27},
    "api_gateway": {"monthly": 3.50, "per_million_requests": 3.50},
    "cdn": {"per_gb": 0.085},
    "object_storage": {"per_gb": 0.023, "base_monthly": 0.50},
    "kafka": {"per_broker_monthly": 162.00},
    "message_queue": {"per_million_messages": 0.40},
    "rate_limiter": {"monthly": 5.00},
    "serverless": {"base_monthly": 10.00},
    "search": {"per_node_monthly": 95.00},
    "auth_service": {"monthly": 50.00},
    "notification": {"monthly": 12.00},
    "dns": {"monthly": 1.50},
}


class AWSCostProvider(CatalogCostProvider):
    provider_name: ClassVar[str] = "AWS"
    disclaimer: ClassVar[str] = (
        "Approximate pricing for AWS US East (N. Virginia). Actual costs depend on region, "
        "usage, reserved instances, and data transfer."
    )
    pricing: ClassVar[dict[str, Any]] = AWS_PRICING
    service_labels: ClassVar[dict[str, str]] = {
        "compute": "EC2 instance(s)",
        "sql_db": "RDS",
        "nosql_db": "DocumentDB",
        "cache": "ElastiCache (Redis)",
        "load_balancer": "Application Load Balancer (ALB)",
        "api_gateway": "Amazon API Gateway",
        "cdn": "Amazon CloudFront",
        "object_storage": "Amazon S3",
        "kafka": "Amazon MSK",
        "message_queue": "Amazon SQS",
        "rate_limiter": "AWS WAF Rate Limiting",
        "serverless": "AWS Lambda",
        "search": "Amazon OpenSearch",
        "auth_service": "Amazon Cognito",
        "notification": "Amazon SNS / SES",
        "dns": "Amazon Route 53",
    }

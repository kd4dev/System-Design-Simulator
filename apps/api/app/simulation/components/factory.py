from typing import Any

from .base import BaseComponentSimulator
from .cache import CacheSimulator
from .cdn import CDNSimulator
from .client import ClientSimulator
from .database import DatabaseSimulator
from .external_api import ExternalAPISimulator
from .extras import (
    AuthServiceSimulator,
    CircuitBreakerSimulator,
    DNSSimulator,
    NotificationServiceSimulator,
    SearchClusterSimulator,
    ServerlessSimulator,
)
from .gateway import GatewaySimulator
from .load_balancer import LoadBalancerSimulator
from .object_storage import ObjectStorageSimulator
from .queue_component import QueueSimulator
from .rate_limiter import RateLimiterSimulator
from .service import ServiceSimulator


def create_component_simulator(node_type: str, config: dict[str, Any]) -> BaseComponentSimulator:
    node_type = (node_type or "").lower().strip()

    if node_type in ("client", "traffic-generator"):
        return ClientSimulator(config)
    if node_type == "api-gateway":
        return GatewaySimulator(config)
    if node_type == "rate-limiter":
        return RateLimiterSimulator(config)
    if node_type in ("load-balancer", "reverse-proxy"):
        return LoadBalancerSimulator(config)
    if node_type == "cdn":
        return CDNSimulator(config)
    if node_type in ("postgresql", "mysql", "mongodb", "database", "dynamodb", "cockroachdb"):
        return DatabaseSimulator(config)
    if node_type in ("redis", "cache", "memcached"):
        return CacheSimulator(config)
    if node_type in ("kafka", "message-queue", "kafka-topic"):
        return QueueSimulator(config)
    if node_type == "external-api":
        return ExternalAPISimulator(config)
    if node_type in ("object-storage", "storage", "s3", "blob"):
        return ObjectStorageSimulator(config)
    if node_type == "circuit-breaker":
        return CircuitBreakerSimulator(config)
    if node_type in ("lambda", "serverless"):
        return ServerlessSimulator(config)
    if node_type == "elasticsearch":
        return SearchClusterSimulator(config)
    if node_type == "auth-service":
        return AuthServiceSimulator(config)
    if node_type == "notification":
        return NotificationServiceSimulator(config)
    if node_type == "dns":
        return DNSSimulator(config)

    return ServiceSimulator(config)

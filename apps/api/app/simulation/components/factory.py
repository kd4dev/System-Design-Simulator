from typing import Any

from .base import BaseComponentSimulator
from .cache import CacheSimulator
from .cdn import CDNSimulator
from .client import ClientSimulator
from .database import DatabaseSimulator
from .external_api import ExternalAPISimulator
from .gateway import GatewaySimulator
from .load_balancer import LoadBalancerSimulator
from .queue_component import QueueSimulator
from .service import ServiceSimulator


def create_component_simulator(node_type: str, config: dict[str, Any]) -> BaseComponentSimulator:
    node_type = node_type.lower()
    
    if node_type == 'client':
        return ClientSimulator(config)
    elif node_type == 'api-gateway' or node_type == 'rate-limiter':
        return GatewaySimulator(config)
    elif node_type in ('load-balancer', 'reverse-proxy'):
        return LoadBalancerSimulator(config)
    elif node_type == 'cdn':
        return CDNSimulator(config)
    elif node_type in ('postgresql', 'mysql', 'mongodb'):
        return DatabaseSimulator(config)
    elif node_type in ('redis', 'cache'):
        return CacheSimulator(config)
    elif node_type in ('kafka', 'message-queue'):
        return QueueSimulator(config)
    elif node_type == 'external-api':
        return ExternalAPISimulator(config)
    else:
        # Default for server, microservice, worker, container, object-storage, etc.
        return ServiceSimulator(config)

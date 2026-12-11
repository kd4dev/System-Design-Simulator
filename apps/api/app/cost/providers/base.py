from abc import ABC, abstractmethod
from typing import Any, ClassVar

from app.schemas.architecture import (
    ArchitectureDefinition,
    extract_node_label,
    extract_node_type,
)
from app.schemas.cost import CostEstimateResponse, CostLineItem


class CostProvider(ABC):
    @abstractmethod
    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        pass


def size_from_config(config: dict[str, Any]) -> str:
    """Determine instance tier based on component capacity and replica count."""
    instances = config.get("instances", config.get("replicas", 1))
    capacity = config.get("requestsPerSecCapacity", config.get("readCapacity", 1000))
    if capacity > 20000 or instances > 4:
        return "large"
    if capacity > 5000 or instances >= 2:
        return "medium"
    return "small"


def replica_count_from_config(config: dict[str, Any]) -> int:
    raw_repl = config.get("replication", 0)
    if isinstance(raw_repl, bool):
        return 2 if raw_repl else 1
    if isinstance(raw_repl, (int, float)):
        return max(1, 1 + int(raw_repl))
    if isinstance(raw_repl, str) and raw_repl.lower() in ("true", "yes", "master-slave", "cluster"):
        return 2
    return 1


class CatalogCostProvider(CostProvider):
    """Shared parameterized cloud cost estimator driven by per-provider pricing tables."""

    provider_name: ClassVar[str] = "AWS"
    disclaimer: ClassVar[str] = (
        "Approximate pricing for educational purposes. Actual costs vary by region, "
        "usage patterns, reserved instances, and discounts."
    )
    pricing: ClassVar[dict[str, Any]] = {}
    service_labels: ClassVar[dict[str, str]] = {}

    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        line_items: list[CostLineItem] = []
        total_monthly = 0.0

        for node in architecture.nodes:
            config = node.config if isinstance(node.config, dict) else {}
            if not config and isinstance(node.data, dict) and isinstance(node.data.get("config"), dict):
                config = node.data["config"]
            node_type = extract_node_type(node)
            label = extract_node_label(node)
            item = self._estimate_node(node.id, node_type, label, config)
            if item:
                line_items.append(item)
                total_monthly += item.monthly_cost

        return CostEstimateResponse(
            provider=self.provider_name,
            line_items=line_items,
            total_monthly=round(total_monthly, 2),
            total_yearly=round(total_monthly * 12, 2),
            currency="USD",
            disclaimer=self.disclaimer,
        )

    def _estimate_node(
        self, node_id: str, node_type: str, label: str, config: dict[str, Any]
    ) -> CostLineItem | None:
        compute_types = {"service", "server", "microservice", "worker", "container"}
        database_types = {"postgresql", "mysql", "mongodb", "database", "dynamodb", "cockroachdb"}
        cache_types = {"redis", "cache", "memcached"}

        if node_type in ("client", "traffic-generator"):
            return None

        if node_type in compute_types:
            size = size_from_config(config)
            instances = max(1, int(config.get("instances", config.get("replicas", 1))))
            tier = self.pricing["compute"][size]
            cost = tier["monthly"] * instances
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{instances}x {tier['name']} {self.service_labels['compute']}",
                monthly_cost=round(cost, 2),
                details=f"On-demand pricing, {size} tier",
            )

        if node_type in database_types:
            size = size_from_config(config)
            tier = self.pricing["database"].get(size, self.pricing["database"]["medium"])
            replicas = replica_count_from_config(config)
            cost = tier["monthly"] * replicas
            db_svc = (
                self.service_labels["nosql_db"]
                if node_type in ("mongodb", "dynamodb")
                else self.service_labels["sql_db"]
            )
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{replicas}x {tier['name']} {db_svc}",
                monthly_cost=round(cost, 2),
                details=f"{'Multi-node' if replicas > 1 else 'Single instance'}, {size} tier",
            )

        if node_type in cache_types:
            size = size_from_config(config)
            tier = self.pricing["cache"].get(size, self.pricing["cache"]["medium"])
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"1x {tier['name']} {self.service_labels['cache']}",
                monthly_cost=round(tier["monthly"], 2),
                details=f"{size} tier",
            )

        if node_type in ("load-balancer", "reverse-proxy"):
            cost = self.pricing["load_balancer"]["monthly"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["load_balancer"],
                monthly_cost=round(cost, 2),
                details="Base load balancer cost; capacity units vary with traffic",
            )

        if node_type == "api-gateway":
            gw = self.pricing["api_gateway"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["api_gateway"],
                monthly_cost=round(gw["monthly"], 2),
                details=f"Base + ${gw['per_million_requests']:.2f}/million requests",
            )

        if node_type == "cdn":
            estimated_gb = 1000
            cost = estimated_gb * self.pricing["cdn"]["per_gb"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['cdn']} (~1TB/month)",
                monthly_cost=round(cost, 2),
                details="Estimated for ~1TB monthly egress",
            )

        if node_type in ("object-storage", "storage", "s3", "blob"):
            estimated_gb = 500
            s = self.pricing["object_storage"]
            cost = s["base_monthly"] + estimated_gb * s["per_gb"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['object_storage']} (~500GB)",
                monthly_cost=round(cost, 2),
                details="Estimated for ~500GB standard storage",
            )

        if node_type in ("kafka", "kafka-topic"):
            partitions = int(config.get("partitions", 12))
            brokers = max(3, partitions // 4)
            cost = brokers * self.pricing["kafka"]["per_broker_monthly"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['kafka']} ({brokers} brokers)",
                monthly_cost=round(cost, 2),
                details=f"{brokers} brokers for {partitions} partitions",
            )

        if node_type == "message-queue":
            cost = 10.0 * self.pricing["message_queue"]["per_million_messages"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['message_queue']} (~10M msgs/mo)",
                monthly_cost=round(cost, 2),
                details="Estimated for ~10M messages/month",
            )

        if node_type == "rate-limiter":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["rate_limiter"],
                monthly_cost=round(self.pricing["rate_limiter"]["monthly"], 2),
                details="Managed edge throttling rule base fee",
            )

        if node_type in ("lambda", "serverless"):
            mem_gb = max(0.128, float(config.get("memory", 512)) / 1024.0)
            cost = self.pricing["serverless"]["base_monthly"] + mem_gb * 18.0
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['serverless']} ({int(mem_gb * 1024)}MB)",
                monthly_cost=round(cost, 2),
                details="Estimated for ~5M invocations/month",
            )

        if node_type == "elasticsearch":
            shards = max(1, int(config.get("shards", 5)))
            nodes = max(2, (shards + 1) // 2)
            cost = nodes * self.pricing["search"]["per_node_monthly"]
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=f"{self.service_labels['search']} ({nodes} nodes)",
                monthly_cost=round(cost, 2),
                details=f"{nodes} data nodes supporting {shards} shards",
            )

        if node_type == "auth-service":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["auth_service"],
                monthly_cost=round(self.pricing["auth_service"]["monthly"], 2),
                details="Managed identity & token verification tier",
            )

        if node_type == "notification":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["notification"],
                monthly_cost=round(self.pricing["notification"]["monthly"], 2),
                details="Estimated for ~1M push/email deliveries/month",
            )

        if node_type == "dns":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description=self.service_labels["dns"],
                monthly_cost=round(self.pricing["dns"]["monthly"], 2),
                details="Hosted zone + health check queries",
            )

        if node_type == "circuit-breaker":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description="In-app resilience / service mesh policy",
                monthly_cost=0.0,
                details="Zero standalone infrastructure fee",
            )

        if node_type == "external-api":
            return CostLineItem(
                component_id=node_id,
                component_type=node_type,
                component_label=label,
                resource_description="External API (cost depends on provider)",
                monthly_cost=0.0,
                details="Cost determined by third-party provider",
            )

        return None

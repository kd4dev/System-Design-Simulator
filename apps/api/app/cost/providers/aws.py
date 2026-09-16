from app.cost.providers.base import CostProvider
from app.schemas.architecture import ArchitectureDefinition
from app.schemas.cost import CostEstimateResponse, CostLineItem

# Approximate AWS pricing (US East, on-demand, monthly)
# These are clearly approximate and for educational/estimation purposes only.
AWS_PRICING = {
    'compute': {
        'small': {'name': 't3.small', 'monthly': 15.0},
        'medium': {'name': 't3.medium', 'monthly': 35.0},
        'large': {'name': 't3.large', 'monthly': 70.0},
        'xlarge': {'name': 't3.xlarge', 'monthly': 140.0},
    },
    'database': {
        'small': {'name': 'db.t3.medium', 'monthly': 49.93},
        'medium': {'name': 'db.r5.large', 'monthly': 175.20},
        'large': {'name': 'db.r5.xlarge', 'monthly': 350.40},
    },
    'cache': {
        'small': {'name': 'cache.t3.small', 'monthly': 24.82},
        'medium': {'name': 'cache.t3.medium', 'monthly': 49.64},
        'large': {'name': 'cache.r5.large', 'monthly': 131.40},
    },
    'load_balancer': {'monthly': 22.27},  # ALB base cost
    'api_gateway': {'monthly': 3.50, 'per_million_requests': 3.50},
    'cdn': {'monthly': 0.085, 'per_gb': 0.085},  # CloudFront per GB
    'object_storage': {'per_gb': 0.023, 'base_monthly': 0.50},  # S3
    'kafka': {'per_broker_monthly': 162.00},  # Amazon MSK
    'message_queue': {'per_million_messages': 0.40, 'base_monthly': 0.00},  # SQS
}


def _size_from_config(config: dict) -> str:
    """Determine instance size based on component config."""
    instances = config.get('instances', config.get('replicas', 1))
    capacity = config.get('requestsPerSecCapacity', config.get('readCapacity', 1000))
    if capacity > 20000 or instances > 4:
        return 'large'
    if capacity > 5000 or instances >= 2:
        return 'medium'
    return 'small'


class AWSCostProvider(CostProvider):
    """Approximate AWS cost estimation using static pricing tables.
    
    DISCLAIMER: These are approximate prices for educational purposes.
    Actual AWS costs vary by region, usage patterns, reserved instances,
    savings plans, and many other factors.
    """

    def estimate(self, architecture: ArchitectureDefinition) -> CostEstimateResponse:
        line_items: list[CostLineItem] = []
        total_monthly = 0.0

        for node in architecture.nodes:
            config = node.config if isinstance(node.config, dict) else {}
            item = self._estimate_node(node.id, node.type, node.label, config)
            if item:
                line_items.append(item)
                total_monthly += item.monthly_cost

        return CostEstimateResponse(
            provider='AWS',
            line_items=line_items,
            total_monthly=round(total_monthly, 2),
            total_yearly=round(total_monthly * 12, 2),
            currency='USD',
            disclaimer='Approximate pricing for US East (N. Virginia). Actual costs depend on region, usage, reserved instances, and other factors.'
        )

    def _estimate_node(self, node_id: str, node_type: str, label: str, config: dict) -> CostLineItem | None:
        compute_types = {'service', 'server', 'microservice', 'worker', 'container'}
        database_types = {'postgresql', 'mysql', 'mongodb'}
        cache_types = {'redis', 'cache'}

        if node_type in compute_types:
            return self._estimate_compute(node_id, node_type, label, config)
        elif node_type in database_types:
            return self._estimate_database(node_id, node_type, label, config)
        elif node_type in cache_types:
            return self._estimate_cache(node_id, node_type, label, config)
        elif node_type == 'load-balancer' or node_type == 'reverse-proxy':
            return self._estimate_lb(node_id, node_type, label, config)
        elif node_type == 'api-gateway':
            return self._estimate_gateway(node_id, label, config)
        elif node_type == 'cdn':
            return self._estimate_cdn(node_id, label, config)
        elif node_type == 'object-storage':
            return self._estimate_storage(node_id, label, config)
        elif node_type == 'kafka':
            return self._estimate_kafka(node_id, label, config)
        elif node_type == 'message-queue':
            return self._estimate_mq(node_id, label, config)
        elif node_type == 'external-api':
            return CostLineItem(
                component_id=node_id, component_type=node_type,
                component_label=label,
                resource_description='External API (cost depends on provider)',
                monthly_cost=0.0, details='Cost determined by third-party provider'
            )
        elif node_type == 'client':
            return None  # Clients don't have infrastructure cost
        elif node_type == 'rate-limiter':
            return CostLineItem(
                component_id=node_id, component_type=node_type,
                component_label=label,
                resource_description='AWS WAF / API Gateway rate limiting',
                monthly_cost=5.0, details='WAF base fee'
            )
        return None

    def _estimate_compute(self, nid: str, ntype: str, label: str, config: dict) -> CostLineItem:
        size = _size_from_config(config)
        instances = config.get('instances', config.get('replicas', 1))
        pricing = AWS_PRICING['compute'][size]
        cost = pricing['monthly'] * instances
        return CostLineItem(
            component_id=nid, component_type=ntype, component_label=label,
            resource_description=f"{instances}x {pricing['name']} EC2 instance(s)",
            monthly_cost=round(cost, 2),
            details=f"On-demand pricing, {size} tier"
        )

    def _estimate_database(self, nid: str, ntype: str, label: str, config: dict) -> CostLineItem:
        size = _size_from_config(config)
        pricing = AWS_PRICING['database'].get(size, AWS_PRICING['database']['medium'])
        replicas = 2 if config.get('replication', False) else 1
        cost = pricing['monthly'] * replicas
        db_service = 'RDS' if ntype in ('postgresql', 'mysql') else 'DocumentDB'
        return CostLineItem(
            component_id=nid, component_type=ntype, component_label=label,
            resource_description=f"{replicas}x {pricing['name']} {db_service}",
            monthly_cost=round(cost, 2),
            details=f"{'Multi-AZ' if replicas > 1 else 'Single instance'}, {size} tier"
        )

    def _estimate_cache(self, nid: str, ntype: str, label: str, config: dict) -> CostLineItem:
        size = _size_from_config(config)
        pricing = AWS_PRICING['cache'].get(size, AWS_PRICING['cache']['medium'])
        return CostLineItem(
            component_id=nid, component_type=ntype, component_label=label,
            resource_description=f"1x {pricing['name']} ElastiCache (Redis)",
            monthly_cost=round(pricing['monthly'], 2),
            details=f"{size} tier"
        )

    def _estimate_lb(self, nid: str, ntype: str, label: str, config: dict) -> CostLineItem:
        cost = AWS_PRICING['load_balancer']['monthly']
        return CostLineItem(
            component_id=nid, component_type=ntype, component_label=label,
            resource_description='Application Load Balancer (ALB)',
            monthly_cost=round(cost, 2),
            details='Base cost, LCU charges vary with traffic'
        )

    def _estimate_gateway(self, nid: str, label: str, config: dict) -> CostLineItem:
        base = AWS_PRICING['api_gateway']['monthly']
        return CostLineItem(
            component_id=nid, component_type='api-gateway', component_label=label,
            resource_description='Amazon API Gateway',
            monthly_cost=round(base, 2),
            details=rf"Base + \${AWS_PRICING['api_gateway']['per_million_requests']}/million requests"
        )

    def _estimate_cdn(self, nid: str, label: str, config: dict) -> CostLineItem:
        # Estimate based on moderate traffic
        estimated_gb = 1000  # 1TB/month estimate
        cost = estimated_gb * AWS_PRICING['cdn']['per_gb']
        return CostLineItem(
            component_id=nid, component_type='cdn', component_label=label,
            resource_description='Amazon CloudFront (~1TB/month)',
            monthly_cost=round(cost, 2),
            details='Estimated for ~1TB monthly data transfer'
        )

    def _estimate_storage(self, nid: str, label: str, config: dict) -> CostLineItem:
        estimated_gb = 500
        cost = AWS_PRICING['object_storage']['base_monthly'] + (estimated_gb * AWS_PRICING['object_storage']['per_gb'])
        return CostLineItem(
            component_id=nid, component_type='object-storage', component_label=label,
            resource_description='Amazon S3 (~500GB)',
            monthly_cost=round(cost, 2),
            details='Estimated for ~500GB storage'
        )

    def _estimate_kafka(self, nid: str, label: str, config: dict) -> CostLineItem:
        partitions = config.get('partitions', 12)
        brokers = max(3, partitions // 4)  # Rough broker estimate
        cost = brokers * AWS_PRICING['kafka']['per_broker_monthly']
        return CostLineItem(
            component_id=nid, component_type='kafka', component_label=label,
            resource_description=f'Amazon MSK ({brokers} brokers)',
            monthly_cost=round(cost, 2),
            details=f"{brokers} brokers for {partitions} partitions"
        )

    def _estimate_mq(self, nid: str, label: str, config: dict) -> CostLineItem:
        estimated_messages = 10_000_000  # 10M/month
        cost = (estimated_messages / 1_000_000) * AWS_PRICING['message_queue']['per_million_messages']
        return CostLineItem(
            component_id=nid, component_type='message-queue', component_label=label,
            resource_description='Amazon SQS (~10M messages/month)',
            monthly_cost=round(cost, 2),
            details='Estimated for ~10M messages/month'
        )

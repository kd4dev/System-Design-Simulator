from app.cost.engine import CostEngine
from app.cost.providers.aws import AWSCostProvider
from app.schemas.architecture import (
    ArchitectureDefinition,
    ArchitectureNode,
    NodePosition,
    SimulationSettings,
    TrafficPattern,
)


def test_aws_cost():
    provider = AWSCostProvider()
    node = ArchitectureNode(
        id="n1",
        type="service",
        label="Svc",
        position=NodePosition(x=0, y=0),
        config={"replicas": 2},
    )
    settings = SimulationSettings(trafficPattern=TrafficPattern(type="constant", rate=100), duration=60)
    arch = ArchitectureDefinition(nodes=[node], edges=[], settings=settings)

    res = provider.estimate(arch)
    assert res.total_monthly == 70.0  # 2 * 35.0


def test_cost_resolves_react_flow_custom_nodes():
    """Nodes serialized as type='custom' with data.componentType must still be priced."""
    engine = CostEngine()
    arch = ArchitectureDefinition(
        nodes=[
            ArchitectureNode(
                id="db1",
                type="custom",
                label="Primary Postgres",
                position=NodePosition(x=0, y=0),
                config={"readCapacity": 8000, "replication": 2},
                data={"componentType": "postgresql", "label": "Primary Postgres"},
            ),
            ArchitectureNode(
                id="c1",
                type="custom",
                label="Clients",
                position=NodePosition(x=0, y=0),
                data={"componentType": "client", "label": "Clients"},
            ),
        ]
    )

    aws_res = engine.estimate(arch, "aws")
    gcp_res = engine.estimate(arch, "gcp")
    azure_res = engine.estimate(arch, "azure")

    assert aws_res.provider == "AWS"
    assert gcp_res.provider == "GCP"
    assert azure_res.provider == "Azure"
    # 1 primary + 2 read replicas = 3 * 175.20 = 525.60
    assert aws_res.total_monthly == 525.60
    assert gcp_res.total_monthly > 0
    assert azure_res.total_monthly > 0

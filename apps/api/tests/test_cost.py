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
    node = ArchitectureNode(id="n1", type="service", label="Svc", position=NodePosition(x=0, y=0), config={"replicas": 2})
    settings = SimulationSettings(trafficPattern=TrafficPattern(type="constant", rate=100), duration=60)
    arch = ArchitectureDefinition(nodes=[node], edges=[], settings=settings)
    
    res = provider.estimate(arch)
    assert res.total_monthly == 70.0 # 2 * 35.0

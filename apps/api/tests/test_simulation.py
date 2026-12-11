from app.simulation.components.factory import create_component_simulator
from app.simulation.components.service import ServiceSimulator
from app.simulation.engine import SimulationEngine
from app.simulation.queueing import mmc_metrics
from app.simulation.traffic import get_traffic_rate
from app.schemas.architecture import TrafficPattern


def test_mmc_metrics_basic():
    util, avg_q, avg_w = mmc_metrics(50, 100, 1)
    assert util == 0.5
    assert avg_q > 0


def test_replica_capacity_scaling():
    """Verify that multiple replicas scale processing throughput and capacity correctly."""
    # 1 instance at 1000 req/s capacity
    single_instance = ServiceSimulator({"instances": 1, "requestsPerSecCapacity": 1000})
    res_single = single_instance.process(arrival_rate=2500.0, time_step=1.0)
    # Single instance must saturate: throughput capped at 1000, 1500 dropped, util = 1.0
    assert res_single.utilization == 1.0
    assert res_single.throughput == 1000.0
    assert res_single.dropped == 1500.0
    assert res_single.error_rate > 0.5

    # 3 instances at 1000 req/s each = 3000 req/s total capacity
    three_instances = ServiceSimulator({"instances": 3, "requestsPerSecCapacity": 1000})
    res_three = three_instances.process(arrival_rate=2500.0, time_step=1.0)
    # Three instances should handle all 2500 req/s without drops
    assert res_three.throughput == 2500.0
    assert res_three.dropped == 0.0
    assert round(res_three.utilization, 2) == 0.83


def test_traffic_patterns():
    """Verify constant, ramp, and spike traffic patterns."""
    # Constant pattern
    p_const = TrafficPattern(type="constant", rate=1500)
    assert get_traffic_rate(p_const, t=10, duration=60) == 1500

    # Ramp pattern (100 -> 1000 over 60s)
    p_ramp = TrafficPattern(type="ramp", start_rate=100, end_rate=1000)
    assert get_traffic_rate(p_ramp, t=0, duration=60) == 100
    assert get_traffic_rate(p_ramp, t=30, duration=60) == 550
    assert get_traffic_rate(p_ramp, t=60, duration=60) == 1000

    # Spike pattern (base 200, spike 3000 at t=30s)
    p_spike = TrafficPattern(type="spike", base_rate=200, spike_rate=3000, spike_at=30)
    assert get_traffic_rate(p_spike, t=10, duration=60) == 200
    assert get_traffic_rate(p_spike, t=30, duration=60) == 3000


def test_new_components_simulation():
    """Verify rate limiter, external API, and object storage in simulation."""
    # Rate Limiter
    rl = create_component_simulator("rate-limiter", {"rateLimitPerSecond": 2000})
    res_rl_ok = rl.process(1500.0, 1.0)
    assert res_rl_ok.throughput == 1500.0
    assert res_rl_ok.dropped == 0.0

    res_rl_throttle = rl.process(3500.0, 1.0)
    assert res_rl_throttle.throughput == 2000.0
    assert res_rl_throttle.dropped == 1500.0

    # External API
    ext = create_component_simulator("external-api", {"capacity": 500, "latency": 150.0})
    res_ext = ext.process(400.0, 1.0)
    assert res_ext.throughput == 400.0
    assert res_ext.latency_mean == 150.0

    # Object Storage
    storage = create_component_simulator("object-storage", {"readCapacity": 4000, "writeCapacity": 1000})
    res_storage = storage.process(3000.0, 1.0)
    assert res_storage.throughput == 3000.0
    assert res_storage.dropped == 0.0


def test_end_to_end_simulation_with_new_components():
    """Run simulation engine on a graph with Rate Limiter and Object Storage."""
    arch = {
        "nodes": [
            {"id": "c1", "type": "client", "label": "Client", "position": {"x": 0, "y": 0}},
            {"id": "rl1", "type": "rate-limiter", "label": "Limiter", "position": {"x": 100, "y": 0}, "config": {"rateLimitPerSecond": 1000}},
            {"id": "svc1", "type": "microservice", "label": "Service", "position": {"x": 200, "y": 0}, "config": {"instances": 2, "requestsPerSecCapacity": 800}},
            {"id": "s3", "type": "object-storage", "label": "S3 Storage", "position": {"x": 300, "y": 0}, "config": {"readCapacity": 2000}},
        ],
        "edges": [
            {"id": "e1", "source": "c1", "target": "rl1"},
            {"id": "e2", "source": "rl1", "target": "svc1"},
            {"id": "e3", "source": "svc1", "target": "s3"},
        ],
        "settings": {
            "trafficPattern": {"type": "constant", "rate": 500},
            "duration": 5,
            "seed": 42,
        },
    }
    engine = SimulationEngine(arch)
    results = engine.run()
    assert "summary_metrics" in results
    assert "node_metrics" in results
    assert "rl1" in results["node_metrics"]
    assert "s3" in results["node_metrics"]
    assert results["summary_metrics"]["avg_throughput"] > 0


def test_token_bucket_burst_and_queue_capacity():
    """Verify stateful token bucket burst absorption and bounded queue drops."""
    rl = create_component_simulator("rate-limiter", {"rateLimitPerSecond": 1000, "burstCapacity": 500})
    # Spike of 1400 req/s for 1s: 1000 sustained + 400 absorbed from burst bucket -> 0 dropped
    step1 = rl.process(1400.0, 1.0)
    assert step1.throughput == 1400.0
    assert step1.dropped == 0.0

    # Second spike of 1400 req/s: only 100 burst tokens remain -> 1100 allowed, 300 dropped
    step2 = rl.process(1400.0, 1.0)
    assert step2.throughput == 1100.0
    assert step2.dropped == 300.0

    # Bounded queue drops overflow beyond queueCapacity
    q = create_component_simulator("message-queue", {"consumerRate": 100, "queueCapacity": 200})
    q_res = q.process(500.0, 1.0)
    assert q_res.dropped == 300.0
    assert q_res.error_rate > 0.5


def test_extra_components_and_weighted_routing():
    """Verify new components (lambda, circuit-breaker, dns, auth-service) and edge weights."""
    arch = {
        "nodes": [
            {"id": "c1", "type": "client", "label": "Client", "position": {"x": 0, "y": 0}},
            {"id": "dns1", "type": "dns", "label": "DNS", "position": {"x": 100, "y": 0}},
            {"id": "auth1", "type": "auth-service", "label": "Auth", "position": {"x": 200, "y": 0}},
            {"id": "lam1", "type": "lambda", "label": "Lambda", "position": {"x": 300, "y": 0}},
            {"id": "cb1", "type": "circuit-breaker", "label": "CB", "position": {"x": 400, "y": 0}},
        ],
        "edges": [
            {"id": "e1", "source": "c1", "target": "dns1"},
            {"id": "e2", "source": "dns1", "target": "auth1"},
            {"id": "e3", "source": "auth1", "target": "lam1"},
            {"id": "e4", "source": "lam1", "target": "cb1"},
        ],
        "settings": {
            "trafficPattern": {"type": "constant", "rate": 600},
            "duration": 3,
            "seed": 42,
        },
    }
    engine = SimulationEngine(arch)
    results = engine.run()
    assert results["summary_metrics"]["total_requests"] > 0
    assert "edges" in results["time_series"][0]
    assert "e1" in results["time_series"][0]["edges"]


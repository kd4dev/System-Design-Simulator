from app.services.validation import ValidationService


def test_validation_empty():
    svc = ValidationService()
    res = svc.validate_architecture({"nodes": [], "edges": []})
    assert res.valid is False


def test_validation_valid_pipeline_with_terminal_sinks():
    """Databases, caches, and storage components should not produce 'does not send traffic anywhere' warnings."""
    svc = ValidationService()
    architecture = {
        "nodes": [
            {"id": "client-1", "type": "architectureNode", "data": {"componentType": "client", "label": "Client"}},
            {"id": "lb-1", "type": "architectureNode", "data": {"componentType": "load-balancer", "label": "LB"}},
            {"id": "api-1", "type": "architectureNode", "data": {"componentType": "microservice", "label": "API"}},
            {"id": "cache-1", "type": "architectureNode", "data": {"componentType": "redis", "label": "Redis"}},
            {"id": "db-1", "type": "architectureNode", "data": {"componentType": "postgresql", "label": "Postgres"}},
        ],
        "edges": [
            {"id": "e1", "source": "client-1", "target": "lb-1"},
            {"id": "e2", "source": "lb-1", "target": "api-1"},
            {"id": "e3", "source": "api-1", "target": "cache-1"},
            {"id": "e4", "source": "api-1", "target": "db-1"},
        ]
    }
    res = svc.validate_architecture(architecture)
    assert res.valid is True
    # Ensure neither Redis nor Postgres has "does not send traffic anywhere"
    traffic_anywhere_warnings = [w for w in res.warnings if "does not send traffic anywhere" in w.message or "does not forward traffic" in w.message]
    assert len(traffic_anywhere_warnings) == 0


def test_validation_dangling_service_warns():
    """An intermediate service without outgoing connections should warn."""
    svc = ValidationService()
    architecture = {
        "nodes": [
            {"id": "client-1", "type": "architectureNode", "data": {"componentType": "client", "label": "Client"}},
            {"id": "service-1", "type": "architectureNode", "data": {"componentType": "microservice", "label": "Service"}},
        ],
        "edges": [
            {"id": "e1", "source": "client-1", "target": "service-1"}
        ]
    }
    res = svc.validate_architecture(architecture)
    assert res.valid is True
    assert any("does not forward traffic anywhere" in w.message for w in res.warnings)


def test_validation_detects_cycles_and_self_loops():
    svc = ValidationService()
    architecture = {
        "nodes": [
            {"id": "c1", "type": "client", "label": "Client"},
            {"id": "s1", "type": "microservice", "label": "Service A"},
            {"id": "s2", "type": "microservice", "label": "Service B"},
        ],
        "edges": [
            {"id": "e1", "source": "c1", "target": "s1"},
            {"id": "e2", "source": "s1", "target": "s2"},
            {"id": "e3", "source": "s2", "target": "s1"},
        ],
    }
    res = svc.validate_architecture(architecture)
    assert res.valid is True
    assert any("Cyclic routing" in w.message for w in res.warnings)



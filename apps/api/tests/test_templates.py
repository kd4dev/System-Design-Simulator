import pytest


@pytest.mark.asyncio
async def test_templates_flow(client, make_token):
    token = make_token(user_id="user_template_tester")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Get templates (public endpoint)
    res = await client.get("/api/templates")
    assert res.status_code == 200
    templates = res.json()
    assert len(templates) >= 1
    tmpl = templates[0]
    assert tmpl["id"] == "tmpl-ecommerce-api"
    assert "nodes" in tmpl["architecture"]

    # 2. Use template to create a project for authenticated user
    use_res = await client.post(
        f"/api/templates/{tmpl['id']}/use",
        headers=headers,
        json={"name": "My Cloned E-Commerce"},
    )
    assert use_res.status_code == 200
    project = use_res.json()
    assert project["name"] == "My Cloned E-Commerce"
    assert len(project["architecture"]["nodes"]) == 5

    # 3. Simulate the cloned template project
    sim_res = await client.post(
        f"/api/projects/{project['id']}/simulate",
        headers=headers,
        json={"trafficPattern": "constant", "rate": 5000, "duration": 15},
    )
    assert sim_res.status_code == 200
    sim_data = sim_res.json()
    assert "simulation" in sim_data
    assert "cost" in sim_data
    assert sim_data["simulation"]["summary_metrics"]["avg_throughput"] > 0

    # 4. Clean up
    del_res = await client.delete(f"/api/projects/{project['id']}", headers=headers)
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_all_templates_validate_and_simulate(client):
    """Every catalog template must pass validation and run simulation cleanly."""
    from app.services.validation import ValidationService
    from app.simulation.engine import SimulationEngine

    res = await client.get("/api/templates")
    assert res.status_code == 200
    templates = res.json()
    assert len(templates) == 6

    val_svc = ValidationService()
    for tmpl in templates:
        validation = val_svc.validate_architecture(tmpl["architecture"])
        assert validation.valid is True, f"{tmpl['id']} failed validation"
        assert len(validation.errors) == 0

    superapp = next(t for t in templates if t["id"] == "tmpl-superapp-delivery")
    sim_res = SimulationEngine(superapp["architecture"]).run()
    assert sim_res["summary_metrics"]["total_requests"] > 0
    assert len(sim_res["node_metrics"]) == 20


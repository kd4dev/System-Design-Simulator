import pytest


@pytest.mark.asyncio
async def test_templates_flow(client):
    # 1. Get templates
    res = await client.get("/api/templates")
    assert res.status_code == 200
    templates = res.json()
    assert len(templates) >= 1
    tmpl = templates[0]
    assert tmpl["id"] == "tmpl-ecommerce-api"
    assert "nodes" in tmpl["architecture"]
    assert len(tmpl["architecture"]["nodes"]) == 5

    # 2. Use template to create a project
    use_res = await client.post(
        f"/api/templates/{tmpl['id']}/use",
        json={"name": "My Cloned E-Commerce"},
    )
    assert use_res.status_code == 200
    project = use_res.json()
    assert project["name"] == "My Cloned E-Commerce"
    assert len(project["architecture"]["nodes"]) == 5

    # 3. Simulate the cloned template project
    sim_res = await client.post(
        f"/api/projects/{project['id']}/simulate",
        json={"trafficPattern": "constant", "rate": 5000, "duration": 15},
    )
    assert sim_res.status_code == 200
    sim_data = sim_res.json()
    assert "simulation" in sim_data
    assert "cost" in sim_data
    assert sim_data["simulation"]["summary_metrics"]["avg_throughput"] > 0

    # 4. Clean up
    del_res = await client.delete(f"/api/projects/{project['id']}")
    assert del_res.status_code == 204

import pytest


@pytest.mark.asyncio
async def test_list_projects(client):
    # With API_DEBUG=true, auto-authenticates as dev user and returns 200
    response = await client.get("/api/projects")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


@pytest.mark.asyncio
async def test_create_and_simulate_project(client):
    # 1. Create a project
    create_res = await client.post(
        "/api/projects",
        json={
            "name": "E2E Test Architecture",
            "description": "Integration test project",
            "architecture": {
                "schemaVersion": "1.0",
                "nodes": [
                    {
                        "id": "client-1",
                        "type": "client",
                        "label": "Client",
                        "position": {"x": 0, "y": 0},
                        "config": {"type": "browser"},
                    },
                    {
                        "id": "server-1",
                        "type": "microservice",
                        "label": "API Server",
                        "position": {"x": 200, "y": 0},
                        "config": {"instances": 2, "requestsPerSecCapacity": 2000},
                    },
                ],
                "edges": [
                    {"id": "e1", "source": "client-1", "target": "server-1"}
                ],
                "settings": {
                    "trafficPattern": {"type": "constant", "rate": 500},
                    "duration": 10,
                },
            },
        },
    )
    assert create_res.status_code == 201
    project = create_res.json()
    project_id = project["id"]

    # 2. Run simulation synchronously
    sim_res = await client.post(
        f"/api/projects/{project_id}/simulate",
        json={"trafficPattern": "constant", "rate": 500, "duration": 10},
    )
    assert sim_res.status_code == 200
    sim_data = sim_res.json()
    assert "simulation" in sim_data
    assert "cost" in sim_data
    assert "summary_metrics" in sim_data["simulation"]
    assert "total_monthly" in sim_data["cost"]

    # 3. Clean up / delete project
    del_res = await client.delete(f"/api/projects/{project_id}")
    assert del_res.status_code == 204

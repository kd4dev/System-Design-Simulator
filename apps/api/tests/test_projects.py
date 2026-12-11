import pytest


@pytest.mark.asyncio
async def test_project_crud_and_ownership(client, make_token):
    token_a = make_token(user_id="user_alice_1")
    token_b = make_token(user_id="user_bob_2")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 1. Create a project for Alice
    create_res = await client.post(
        "/api/projects",
        headers=headers_a,
        json={
            "name": "Alice Architecture",
            "description": "Alice's project",
            "architecture": {
                "nodes": [
                    {
                        "id": "client-1",
                        "type": "client",
                        "label": "Client",
                        "position": {"x": 0, "y": 0},
                        "config": {"requestsPerSecond": 1000},
                    },
                    {
                        "id": "server-1",
                        "type": "microservice",
                        "label": "API Server",
                        "position": {"x": 200, "y": 0},
                        "config": {"instances": 2, "requestsPerSecCapacity": 1500},
                    },
                ],
                "edges": [{"id": "e1", "source": "client-1", "target": "server-1"}],
                "settings": {"trafficPattern": {"type": "constant", "rate": 500}, "duration": 10},
            },
        },
    )
    assert create_res.status_code == 201
    project = create_res.json()
    project_id = project["id"]
    assert project["name"] == "Alice Architecture"

    # 2. Alice can retrieve her project
    get_res = await client.get(f"/api/projects/{project_id}", headers=headers_a)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == project_id

    # 3. Bob CANNOT access Alice's project (Must return 403 Forbidden)
    bob_get_res = await client.get(f"/api/projects/{project_id}", headers=headers_b)
    assert bob_get_res.status_code == 403

    # 4. Bob CANNOT simulate Alice's project
    bob_sim_res = await client.post(
        f"/api/projects/{project_id}/simulate",
        headers=headers_b,
        json={"rate": 500, "duration": 10},
    )
    assert bob_sim_res.status_code == 403

    # 5. Alice can run simulation and simulation history is created
    sim_res = await client.post(
        f"/api/projects/{project_id}/simulate",
        headers=headers_a,
        json={"trafficPattern": "constant", "rate": 800, "duration": 10},
    )
    assert sim_res.status_code == 200
    sim_data = sim_res.json()
    assert "simulation" in sim_data
    assert "summary_metrics" in sim_data["simulation"]
    assert sim_data["simulation"]["summary_metrics"]["avg_throughput"] > 0

    # 6. Verify simulation history is accessible by Alice
    history_res = await client.get(f"/api/simulations/project/{project_id}", headers=headers_a)
    assert history_res.status_code == 200
    simulations = history_res.json()
    assert len(simulations) >= 1
    assert simulations[0]["project_id"] == project_id
    assert simulations[0]["status"] == "completed"

    # 7. Bob cannot view Alice's simulation history
    bob_history = await client.get(f"/api/simulations/project/{project_id}", headers=headers_b)
    assert bob_history.status_code == 403

    # 8. Alice updates her project
    update_res = await client.put(
        f"/api/projects/{project_id}",
        headers=headers_a,
        json={"name": "Alice Updated Architecture"},
    )
    assert update_res.status_code == 200
    assert update_res.json()["name"] == "Alice Updated Architecture"

    # 9. Alice deletes her project
    del_res = await client.delete(f"/api/projects/{project_id}", headers=headers_a)
    assert del_res.status_code == 204

    # 10. Project is now gone
    not_found_res = await client.get(f"/api/projects/{project_id}", headers=headers_a)
    assert not_found_res.status_code == 404

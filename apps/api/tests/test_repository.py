import pytest
from app.repositories.project import ProjectRepository
from app.repositories.simulation import SimulationRepository


@pytest.mark.asyncio
async def test_mongo_project_repository(mock_db):
    repo = ProjectRepository(mock_db)

    # 1. Create project
    proj = await repo.create({
        "user_id": "user_repo_test_1",
        "name": "Mongo Test Project",
        "description": "Stored in MongoDB",
        "architecture": {"nodes": [], "edges": []},
    })
    assert proj["id"] is not None
    assert proj["name"] == "Mongo Test Project"
    assert proj["user_id"] == "user_repo_test_1"

    # 2. Get by ID
    fetched = await repo.get_by_id(proj["id"])
    assert fetched is not None
    assert fetched["id"] == proj["id"]

    # 3. List by User
    user_projects = await repo.get_all_by_user("user_repo_test_1")
    assert len(user_projects) == 1
    assert user_projects[0]["id"] == proj["id"]

    other_projects = await repo.get_all_by_user("user_other")
    assert len(other_projects) == 0

    # 4. Update
    updated = await repo.update(proj["id"], {"name": "Updated Mongo Project"})
    assert updated is not None
    assert updated["name"] == "Updated Mongo Project"

    # 5. Delete
    deleted = await repo.delete(proj["id"])
    assert deleted is True

    # 6. Verify gone
    assert await repo.get_by_id(proj["id"]) is None


@pytest.mark.asyncio
async def test_mongo_simulation_repository(mock_db):
    repo = SimulationRepository(mock_db)

    sim = await repo.create({
        "project_id": "proj_123",
        "user_id": "user_test",
        "name": "Sim Run 1",
        "config": {"rate": 1000},
        "status": "running",
    })
    assert sim["id"] is not None
    assert sim["status"] == "running"

    # Save results
    completed = await repo.save_results(sim["id"], {
        "summary_metrics": {"avg_throughput": 980.5},
        "time_series": [],
    })
    assert completed["status"] == "completed"
    assert "results" in completed

    # Query results
    res = await repo.get_result_by_simulation_id(sim["id"])
    assert res is not None
    assert res["summary_metrics"]["avg_throughput"] == 980.5

    # List by project
    sims = await repo.get_all_by_project("proj_123", user_id="user_test")
    assert len(sims) == 1
    assert sims[0]["id"] == sim["id"]

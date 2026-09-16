import pytest


@pytest.mark.asyncio
async def test_list_projects(client):
    # This expects auth, so should return 401
    response = await client.get("/api/projects")
    assert response.status_code == 401

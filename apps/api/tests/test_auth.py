import pytest


@pytest.mark.asyncio
async def test_unauthorized_request_rejected(client):
    """Requests without a token must return 401 Unauthorized."""
    response = await client.get("/api/projects")
    assert response.status_code == 401
    assert "detail" in response.json()


@pytest.mark.asyncio
async def test_invalid_token_rejected(client):
    """Requests with malformed token must return 401 Unauthorized."""
    response = await client.get(
        "/api/projects",
        headers={"Authorization": "Bearer totally_invalid_garbage_token"},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_valid_token_accepted(client, make_token):
    """Requests with valid token containing user ID are authenticated."""
    token = make_token(user_id="user_clerk_test_999")
    response = await client.get(
        "/api/projects",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    assert response.json() == []

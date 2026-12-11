import jwt
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.core.config import get_settings
from app.core.database import get_db
from app.main import app


class MockCursor:
    def __init__(self, docs):
        self.docs = docs

    def sort(self, field, direction=1):
        rev = direction == -1
        self.docs.sort(key=lambda d: str(d.get(field, "")), reverse=rev)
        return self

    async def to_list(self, length=1000):
        return [dict(d) for d in self.docs[:length]]


class MockCollection:
    def __init__(self):
        self.docs = []

    async def create_index(self, *args, **kwargs):
        pass

    def _matches(self, doc, query):
        if not query:
            return True
        if "$or" in query:
            return any(self._matches(doc, q) for q in query["$or"])
        for k, v in query.items():
            if str(doc.get(k)) != str(v):
                return False
        return True

    async def find_one(self, query):
        for d in self.docs:
            if self._matches(d, query):
                return dict(d)
        return None

    def find(self, query=None):
        matched = [d for d in self.docs if self._matches(d, query or {})]
        return MockCursor(matched)

    async def insert_one(self, doc):
        from bson import ObjectId
        d = dict(doc)
        if "_id" not in d:
            d["_id"] = ObjectId()
        self.docs.append(d)

        class Result:
            inserted_id = d["_id"]

        return Result()

    async def find_one_and_update(self, query, update, return_document=True):
        for d in self.docs:
            if self._matches(d, query):
                set_fields = update.get("$set", {})
                d.update(set_fields)
                return dict(d)
        return None

    async def delete_one(self, query):
        for i, d in enumerate(self.docs):
            if self._matches(d, query):
                self.docs.pop(i)

                class Result:
                    deleted_count = 1

                return Result()

        class Result:
            deleted_count = 0

        return Result()

    async def delete_many(self, query):
        before = len(self.docs)
        self.docs = [d for d in self.docs if not self._matches(d, query)]
        removed = before - len(self.docs)

        class Result:
            deleted_count = removed

        return Result()


class MockDatabase:
    def __init__(self):
        self.projects = MockCollection()
        self.simulations = MockCollection()


@pytest_asyncio.fixture
def mock_db():
    return MockDatabase()


@pytest_asyncio.fixture
def make_token():
    def _make(user_id="user_clerk_123", email="user@example.com"):
        payload = {"sub": user_id, "email": email}
        # In test suite, security.py decodes payload with 'sub' claim
        return jwt.encode(payload, "test_secret", algorithm="HS256")
    return _make


@pytest_asyncio.fixture
async def client(mock_db):
    app.dependency_overrides[get_db] = lambda: mock_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()

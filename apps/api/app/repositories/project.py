from datetime import UTC, datetime
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.repositories.base import normalize_doc, to_id_query


class ProjectRepository:
    def __init__(self, db: AsyncDatabase):
        self.db = db
        self.collection = db.projects

    async def get_by_id(self, project_id: str) -> dict[str, Any] | None:
        doc = await self.collection.find_one(to_id_query(project_id))
        return normalize_doc(doc)

    async def get_all_by_user(self, user_id: str) -> list[dict[str, Any]]:
        cursor = self.collection.find({"user_id": user_id}).sort("updated_at", -1)
        docs = await cursor.to_list(length=1000)
        return [d for doc in docs if (d := normalize_doc(doc)) is not None]

    async def create(self, project_data: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(UTC)
        doc = dict(project_data)
        doc.setdefault("created_at", now)
        doc.setdefault("updated_at", now)
        doc.setdefault("architecture", {"nodes": [], "edges": [], "settings": {}})
        doc.setdefault("settings", {})

        result = await self.collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return normalize_doc(doc) or {}

    async def update(self, project_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        updates_copy = dict(updates)
        updates_copy["updated_at"] = datetime.now(UTC)
        result = await self.collection.find_one_and_update(
            to_id_query(project_id),
            {"$set": updates_copy},
            return_document=True,
        )
        return normalize_doc(result)

    async def delete(self, project_id: str) -> bool:
        result = await self.collection.delete_one(to_id_query(project_id))
        return result.deleted_count > 0

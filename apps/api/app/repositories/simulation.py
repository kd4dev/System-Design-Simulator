from datetime import UTC, datetime
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase

from app.repositories.base import normalize_doc, to_id_query


class SimulationRepository:
    def __init__(self, db: AsyncDatabase):
        self.db = db
        self.collection = db.simulations

    async def get_by_id(self, simulation_id: str) -> dict[str, Any] | None:
        doc = await self.collection.find_one(to_id_query(simulation_id))
        return normalize_doc(doc)

    async def get_all_by_project(self, project_id: str, user_id: str | None = None) -> list[dict[str, Any]]:
        query: dict[str, Any] = {"project_id": project_id}
        if user_id:
            query["user_id"] = user_id
        cursor = self.collection.find(query).sort("created_at", -1)
        docs = await cursor.to_list(length=500)
        return [d for doc in docs if (d := normalize_doc(doc)) is not None]

    async def create(self, sim_data: dict[str, Any]) -> dict[str, Any]:
        now = datetime.now(UTC)
        doc = dict(sim_data)
        doc.setdefault("created_at", now)
        doc.setdefault("status", "running")
        doc.setdefault("config", {})
        doc.setdefault("started_at", now)

        result = await self.collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return normalize_doc(doc) or {}

    async def update_status(
        self, simulation_id: str, status: str, results: dict[str, Any] | None = None
    ) -> dict[str, Any] | None:
        now = datetime.now(UTC)
        update_set: dict[str, Any] = {"status": status}
        if status in ("completed", "failed", "cancelled"):
            update_set["completed_at"] = now
        if results is not None:
            update_set["results"] = results

        result = await self.collection.find_one_and_update(
            to_id_query(simulation_id),
            {"$set": update_set},
            return_document=True,
        )
        return normalize_doc(result)

    async def save_results(self, simulation_id: str, results: dict[str, Any]) -> dict[str, Any] | None:
        return await self.update_status(simulation_id, "completed", results)

    async def get_result_by_simulation_id(self, simulation_id: str) -> dict[str, Any] | None:
        doc = await self.get_by_id(simulation_id)
        if not doc or "results" not in doc:
            return None
        res = dict(doc["results"])
        res["id"] = doc["id"]
        res["simulation_id"] = doc["id"]
        return res

    async def delete_by_project(self, project_id: str, user_id: str | None = None) -> int:
        query: dict[str, Any] = {"project_id": project_id}
        if user_id:
            query["user_id"] = user_id
        result = await self.collection.delete_many(query)
        return getattr(result, "deleted_count", 0)

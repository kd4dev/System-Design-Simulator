from typing import Any

from bson import ObjectId


def to_id_query(id_val: str) -> dict[str, Any]:
    """Build a MongoDB query matching either an ObjectId or string ``_id``."""
    if ObjectId.is_valid(id_val):
        return {"$or": [{"_id": ObjectId(id_val)}, {"_id": id_val}]}
    return {"_id": id_val}


def normalize_doc(doc: dict[str, Any] | None) -> dict[str, Any] | None:
    """Convert MongoDB ``_id`` to a string ``id`` field."""
    if not doc:
        return None
    normalized = dict(doc)
    normalized["id"] = str(normalized.pop("_id"))
    return normalized

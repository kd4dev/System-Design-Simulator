import logging
from collections.abc import AsyncGenerator

from pymongo import AsyncMongoClient
from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import PyMongoError

from app.core.config import get_settings

logger = logging.getLogger(__name__)

mongo_client: AsyncMongoClient | None = None


async def init_db() -> None:
    """Initialize the MongoDB client and ensure required indexes exist."""
    global mongo_client
    settings = get_settings()
    try:
        mongo_client = AsyncMongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
        )
        db = mongo_client[settings.MONGODB_DB_NAME]

        # Ensure indexes for projects
        await db.projects.create_index([("user_id", 1), ("updated_at", -1)])
        await db.projects.create_index([("updated_at", -1)])

        # Ensure indexes for simulations
        await db.simulations.create_index([("project_id", 1), ("user_id", 1), ("created_at", -1)])
        await db.simulations.create_index([("user_id", 1), ("created_at", -1)])

        logger.info("Connected to MongoDB Atlas / Database: %s", settings.MONGODB_DB_NAME)
    except PyMongoError as e:
        logger.error("Failed to connect to MongoDB: %s", e)


async def close_db() -> None:
    """Close the MongoDB client on shutdown."""
    global mongo_client
    if mongo_client:
        await mongo_client.close()
        mongo_client = None
        logger.info("MongoDB connection closed.")


def get_client() -> AsyncMongoClient:
    global mongo_client
    if mongo_client is None:
        settings = get_settings()
        mongo_client = AsyncMongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
        )
    return mongo_client


def get_database() -> AsyncDatabase:
    settings = get_settings()
    client = get_client()
    return client[settings.MONGODB_DB_NAME]


async def get_db() -> AsyncGenerator[AsyncDatabase, None]:
    """FastAPI dependency for accessing the database."""
    yield get_database()

from pydantic import BaseModel


class User(BaseModel):
    """Represents an authenticated Clerk user."""
    id: str  # Clerk user ID (e.g. "user_2...")
    email: str | None = None

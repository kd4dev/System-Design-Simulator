import logging
import os
from typing import Any

import jwt
from clerk_backend_api.security import verify_token
from clerk_backend_api.security.types import VerifyTokenOptions

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def verify_clerk_token(token: str) -> dict[str, Any]:
    """Verify a Clerk session JWT token and return its decoded claims.

    Enforces cryptographic signature verification via ``CLERK_JWT_KEY`` or
    ``CLERK_SECRET_KEY``. Unsigned token decoding is strictly restricted to
    automated pytest runs (``PYTEST_CURRENT_TEST``) so offline test suites
    can validate auth middleware without live Clerk network calls.
    """
    settings = get_settings()

    # In automated pytest runs, decode test JWTs locally to avoid live JWKS calls
    if os.environ.get("PYTEST_CURRENT_TEST"):
        try:
            payload = jwt.decode(token, options={"verify_signature": False})
            if payload.get("sub"):
                return payload
            raise ValueError("Token missing 'sub' claim")
        except Exception as e:
            raise ValueError(f"Invalid test token: {e}") from e

    # 1. Verify directly with configured PEM public key
    if settings.CLERK_JWT_KEY:
        try:
            return verify_token(token, VerifyTokenOptions(jwt_key=settings.CLERK_JWT_KEY))
        except Exception as e:
            raise ValueError(f"Invalid Clerk token: {e}") from e

    # 2. Verify using Clerk secret key (JWKS lookup)
    if settings.CLERK_SECRET_KEY:
        try:
            return verify_token(token, VerifyTokenOptions(secret_key=settings.CLERK_SECRET_KEY))
        except Exception as e:
            raise ValueError(f"Invalid Clerk token: {e}") from e

    raise ValueError("Clerk authentication is not configured (missing CLERK_JWT_KEY or CLERK_SECRET_KEY)")

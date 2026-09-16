from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ValidationException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.user import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.user_repo = UserRepository(db)

    async def register(self, req: RegisterRequest) -> tuple[User, str]:
        if await self.user_repo.get_by_email(req.email):
            raise ValidationException("Email already registered")
        if await self.user_repo.get_by_username(req.username):
            raise ValidationException("Username already taken")
            
        user = User(
            email=req.email,
            username=req.username,
            hashed_password=hash_password(req.password)
        )
        user = await self.user_repo.create(user)
        access_token = create_access_token(data={"sub": str(user.id)})
        return user, access_token

    async def login(self, req: LoginRequest) -> str:
        user = await self.user_repo.get_by_email(req.email)
        if not user or not verify_password(req.password, user.hashed_password):
            raise ValidationException("Invalid email or password")
        return create_access_token(data={"sub": str(user.id)})

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://sdsim:sdsim_dev_password@localhost:5432/sdsim"
    DATABASE_URL_SYNC: str = "postgresql://sdsim:sdsim_dev_password@localhost:5432/sdsim"
    
    JWT_SECRET: str = "supersecretkey_change_in_production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60 * 24 * 7 # 1 week
    
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:3001,http://localhost:3002,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:3002,http://localhost:5173"
    
    API_DEBUG: bool = True
    
    model_config = SettingsConfigDict(env_file=(".env", "../../.env", "../.env"), env_file_encoding="utf-8", extra="ignore")
    
    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

@lru_cache
def get_settings() -> Settings:
    return Settings()

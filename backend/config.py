"""Application settings loaded from environment variables."""

from functools import lru_cache
from typing import Optional

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()
load_dotenv("backend/.env")


class Settings(BaseSettings):
    gemini_api_key: Optional[str] = None
    gemini_model: str = "gemini-2.5-flash"
    database_url: Optional[str] = None
    database_readonly_url: Optional[str] = None
    cors_origins: str = "*"
    sql_max_rows: int = 200
    sql_timeout_ms: int = 8000

    model_config = SettingsConfigDict(
        env_file=(".env", "backend/.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if not raw or raw == "*":
            return ["*"]
        return [origin.strip() for origin in raw.split(",") if origin.strip()]

    @property
    def active_readonly_db_url(self) -> Optional[str]:
        return self.database_readonly_url or self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()

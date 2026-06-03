from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Annotated, List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Report Hub"
    log_level: str = "INFO"

    database_url: str = Field(
        default="sqlite+pysqlite:///./reporthub.db",
        description="SQLAlchemy database URL.",
    )

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_database_url(cls, value):
        # Railway / Heroku expose Postgres as `postgres://` or `postgresql://`.
        # SQLAlchemy 2 with psycopg3 needs the explicit `postgresql+psycopg://` scheme.
        if not isinstance(value, str):
            return value
        if value.startswith("postgres://"):
            value = "postgresql://" + value[len("postgres://"):]
        if value.startswith("postgresql://"):
            value = "postgresql+psycopg://" + value[len("postgresql://"):]
        return value

    storage_dir: Path = Field(default=Path("./storage"))
    max_upload_mb: int = Field(default=50, ge=1, le=1024)
    allowed_extensions: Annotated[List[str], NoDecode] = Field(
        default_factory=lambda: ["pdf", "docx", "xlsx", "csv", "md"]
    )

    cors_origins: Annotated[List[str], NoDecode] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    @field_validator("allowed_extensions", "cors_origins", mode="before")
    @classmethod
    def _split_csv(cls, value):
        if isinstance(value, str):
            return [item.strip().lower() for item in value.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip().lower() for item in value if str(item).strip()]
        return value

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.storage_dir = settings.storage_dir.resolve()
    settings.storage_dir.mkdir(parents=True, exist_ok=True)
    return settings

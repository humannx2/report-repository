from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Iterator

import pytest


@pytest.fixture(scope="session")
def _test_env(tmp_path_factory: pytest.TempPathFactory) -> Iterator[Path]:
    storage_dir = tmp_path_factory.mktemp("storage")
    db_path = tmp_path_factory.mktemp("db") / "test.db"

    os.environ["DATABASE_URL"] = f"sqlite+pysqlite:///{db_path}"
    os.environ["STORAGE_DIR"] = str(storage_dir)
    os.environ["MAX_UPLOAD_MB"] = "1"
    os.environ["ALLOWED_EXTENSIONS"] = "pdf,md,csv,txt"
    os.environ["CORS_ORIGINS"] = "http://testserver"
    os.environ["LOG_LEVEL"] = "WARNING"

    from app.config import get_settings

    get_settings.cache_clear()
    get_settings()

    yield storage_dir


@pytest.fixture()
def client(_test_env: Path) -> Iterator:
    from fastapi.testclient import TestClient

    from app.database import Base, engine
    from app.main import create_app

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    app = create_app()
    with TestClient(app) as test_client:
        yield test_client

    Base.metadata.drop_all(bind=engine)

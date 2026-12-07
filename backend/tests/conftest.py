import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

_tmp_dir = tempfile.TemporaryDirectory()
_db_path = Path(_tmp_dir.name) / "test_portfolio.db"
_upload_dir = Path(_tmp_dir.name) / "uploads"

os.environ["DATABASE_URL"] = f"sqlite:///{_db_path.as_posix()}"
os.environ["UPLOAD_DIR"] = str(_upload_dir)
os.environ["ADMIN_EMAIL"] = "owner-test@example.com"
os.environ["ADMIN_USERNAME"] = "owner_test"
os.environ["ADMIN_PASSWORD"] = "TestOwnerPass#2026"
os.environ["JWT_SECRET_KEY"] = "test-jwt-secret-key-at-least-32-chars-long"

from app.core.config import get_settings  # noqa: E402

get_settings.cache_clear()

from app.core.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.seed_service import run_all_seeds  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        run_all_seeds(db)
    finally:
        db.close()
    yield
    engine.dispose()
    _tmp_dir.cleanup()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c

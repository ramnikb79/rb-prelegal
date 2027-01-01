"""Test fixtures.

The database URL is set before the app is imported, because `app.db` builds the
engine at import time. Each test starts from an empty, freshly seeded schema.
"""

import os
import tempfile
from pathlib import Path

# ignore_cleanup_errors: on Windows the file stays locked until the engine is
# disposed, and the disposal below runs before this directory is removed.
_tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = f"sqlite:///{(Path(_tmp.name) / 'test.db').as_posix()}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import engine, init_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def release_engine():
    """Closes the pooled connections so the temporary database file can be removed."""
    yield
    engine.dispose()


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(engine)
    init_db()
    yield


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client

"""Database engine, session factory and schema creation."""

from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.models import Base, User

LOCAL_USER_EMAIL = "local@prelegal.test"

if settings.database_url.startswith("sqlite:///"):
    # Create the folder holding the SQLite file before the engine opens it.
    Path(settings.database_url.removeprefix("sqlite:///")).parent.mkdir(
        parents=True, exist_ok=True
    )

engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def init_db() -> None:
    """Creates the tables and the single local user used until RBPL-7 adds sign-in."""
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        if session.query(User).filter_by(email=LOCAL_USER_EMAIL).first() is None:
            session.add(User(email=LOCAL_USER_EMAIL, display_name="Local user"))
            session.commit()


def get_session() -> Iterator[Session]:
    """FastAPI dependency yielding a session that is closed after the request."""
    with SessionLocal() as session:
        yield session

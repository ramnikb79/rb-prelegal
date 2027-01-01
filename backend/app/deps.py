"""Shared FastAPI dependencies."""

from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db import LOCAL_USER_EMAIL, get_session
from app.models import User

SessionDep = Annotated[Session, Depends(get_session)]


def get_current_user(session: SessionDep) -> User:
    """The signed-in user.

    Until RBPL-7 adds sign up and sign in there is one local user, seeded by
    `init_db`. Every route that owns data already goes through here, so adding
    real authentication means changing this function and nothing else.
    """
    return session.query(User).filter_by(email=LOCAL_USER_EMAIL).one()


CurrentUser = Annotated[User, Depends(get_current_user)]

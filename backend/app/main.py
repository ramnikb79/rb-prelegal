"""FastAPI application: the API under /api, the built frontend at /."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import truststore
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import init_db
from app.routers import catalog, chat, documents, health

logger = logging.getLogger(__name__)

# Trust the certificates the operating system trusts. Without this the call to
# OpenRouter fails on any network that inspects TLS, because the proxy's root CA
# is in the OS store but not in the one certifi ships. Done here, at the entry
# point, rather than inside `app.llm`, which has no business reconfiguring SSL.
truststore.inject_into_ssl()

# The Next.js dev server runs on its own port, so it needs CORS.
DEV_ORIGINS = ["http://localhost:3000", "http://127.0.0.1:3000"]


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    init_db()
    yield


app = FastAPI(
    title="Prelegal API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=DEV_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

for router in (health.router, catalog.router, chat.router, documents.router):
    app.include_router(router, prefix="/api")

# Mounted last so it never shadows /api. Absent until `npm run build` has run,
# which is how the backend stays usable on its own during frontend development.
if settings.frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=settings.frontend_dist, html=True), name="frontend")
else:
    logger.warning(
        "Frontend build not found at %s; serving the API only. "
        "Run `npm run build` in frontend/ to serve the UI from here.",
        settings.frontend_dist,
    )

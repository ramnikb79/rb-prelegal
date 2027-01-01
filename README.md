# rb-prelegal

A platform for drafting common legal documents from vetted templates.

## Architecture

| Part | Stack | Notes |
|---|---|---|
| `backend/` | FastAPI, SQLAlchemy, SQLite (uv project) | Serves the API under `/api` and the built frontend at `/` |
| `frontend/` | Next.js 16, React 19, Tailwind 4 | Static export (`output: "export"`) into `frontend/out` |
| `templates/` | Markdown | Common Paper agreement templates |
| `catalog.json` | JSON | The document types the product offers |

Everything runs on a single origin, **http://localhost:8000**.

## Running it

```bash
# macOS
scripts/start-mac.sh      scripts/stop-mac.sh

# Linux
scripts/start-linux.sh    scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1 scripts/stop-windows.ps1
```

The start script installs dependencies, builds the frontend, starts the server
and waits for `/api/health`. Logs and the PID go in `.run/`.

Prerequisites: [uv](https://docs.astral.sh/uv/) and Node.js 20+.

## Developing

```bash
cd backend  && uv run uvicorn app.main:app --reload   # API on :8000
cd frontend && npm run dev                            # UI on :3000, calls :8000
```

In development the frontend runs on a different port and reaches the backend
through CORS. A production build is same-origin, so `NEXT_PUBLIC_API_BASE_URL`
is empty.

## Tests

```bash
cd backend  && uv run pytest
cd frontend && npm test && npm run lint
```

## API

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Liveness, used by the start scripts |
| `GET /api/catalog` | Document types, each flagged `available` |
| `GET /api/templates/{slug}` | Raw Markdown of one template |
| `GET/POST/PUT/DELETE /api/documents` | Saved drafts for the current user |

Interactive docs: http://localhost:8000/docs

## Status

See `CLAUDE.md` for the project progress status and what each ticket delivers.

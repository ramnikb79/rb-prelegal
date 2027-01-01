# Prelegal Project

## Overview

This is a SaaS product to allow users to draft legal agreements based on templates in the templates directory.
The user can carry out AI chat in order to establish what document they want and how to fill in the fields.
The available documents are covered in the catalog.json file in the project root, included here:

@catalog.json

`catalog.json` holds 12 entries (11 agreement types plus the Mutual NDA cover page).

## Development process

When instructed to build a feature:

1. Use your Atlassian tools to read the feature instructions from Jira
2. Develop the feature - do not skip any step from the feature-dev 7 step process
3. Thoroughly test the feature with unit tests and integration tests and fix any issues
4. Submit a PR using your github tools

## AI design

When writing code to make calls to LLMs, use OpenRouter and the model `openrouter/free`.  
You should use Structured Outputs so that you can interpret the results and populate fields in the legal document.

There is an OPENROUTER_API_KEY in the .env file in the project root.

### What `openrouter/free` is actually like (measured in RBPL-5)

`openrouter/free` is not one model. Every call is routed to whichever free model
is free at that moment, so the same prompt gives a different answer, of a
different quality, each time. Three behaviours were measured and are handled in
code; do not assume they have gone away:

1. **The JSON schema is sometimes ignored outright** — one probe in four came
   back as plain Markdown. `app/llm.py` parses the reply, asks once more, then
   raises `LLMError`, which the router turns into a 502.
2. **It invents data.** Asked something with no details in it, it answered with
   a complete, plausible draft: "Jane Smith", "Acme Corp", "123 Main St". That
   is the dangerous failure here, because invented values pass `validateMnda`
   and make an empty draft look ready to sign. `GROUNDED_FIELDS` in
   `app/chat.py` keeps names, companies, addresses and modifications only when
   the words appear in what the user actually typed.
3. **It is slow.** Free models queue behind paid traffic and a turn can take
   over a minute, hence `ai_timeout_seconds` defaulting to 120.

Because of all this, the assistant is never the only way to set a value: the
form lives on under the chat and every field stays editable by hand.

Set `AI_MODEL` to pin a single model if the variance gets in the way.

## Technical design

The entire project should be build as an modularized enterprise application with proper folder structures.  
The backend should be in backend/ and be a uv project, using FastAPI.  
The frontend should be in frontend/  
The database should use SQLLite allowing for a users table with sign up and sign in.  
Consider statically building the frontend and serving it via FastAPI, if that will work.

There should be scripts in scripts/ for:

```bash
# Mac
scripts/start-mac.sh    # Start
scripts/stop-mac.sh     # Stop

# Linux
scripts/start-linux.sh
scripts/stop-linux.sh

# Windows
scripts/start-windows.ps1
scripts/stop-windows.ps1
```

Backend available at http://localhost:8000

## Color Scheme

- Accent Yellow: `#ecad0a`
- Blue Primary: `#209dd7`
- Purple Secondary: `#753991` (submit buttons)
- Dark Navy: `#032147` (headings)
- Gray Text: `#888888`

Defined as Tailwind theme tokens in `frontend/app/globals.css`: `navy`, `brand`,
`plum`, `gold`, `muted`. Use those tokens, not raw hex values.

## Project progress status

| Ticket | Scope | Status |
|---|---|---|
| RBPL-2 | Template dataset in `templates/` + `catalog.json` | Done |
| RBPL-3 | Mutual NDA creator prototype (Next.js only) | Done |
| RBPL-4 | V1 technical foundation: FastAPI backend, SQLite, static-export frontend, start/stop scripts | Done |
| RBPL-5 | AI chat via OpenRouter, still Mutual NDA only | Done |
| RBPL-6 | Expand to all catalog document types | Not started |
| RBPL-7 | Multiple users (sign up / sign in) and final polish | Not started |

### What exists today (after RBPL-5)

- **Backend** `backend/` — uv project. `app/config.py` settings, `app/db.py`
  engine and seeding, `app/models.py` (`User`, `Document`), `app/schemas.py`,
  `app/catalog.py` (catalog + template loading), `app/deps.py`, `app/llm.py`
  (OpenRouter), `app/chat.py` (the MNDA conversation), and `app/routers/`
  (`health`, `catalog`, `chat`, `documents`). 44 pytest tests.
- **Frontend** `frontend/` — Next.js static export (`output: "export"`). The
  MNDA page is a chat with the assistant, with the form kept as a "Review
  fields" drawer beneath it. 33 vitest tests.
- **Serving** — FastAPI mounts `frontend/out` at `/` and the API at `/api`, so
  everything is same-origin on port 8000. The mount is skipped if the frontend
  has not been built, leaving the API usable on its own.
- **Database** — SQLite at `data/prelegal.db`, created on startup.

### Deliberately not built yet

- **No authentication.** `app/deps.py:get_current_user` returns one seeded local
  user. RBPL-7 replaces that single function and removes the seeding in `db.py`.
- **Only the Mutual NDA has an editor.** `AVAILABLE_SLUGS` in `app/catalog.py`
  gates this. RBPL-6 adds the other types and will need a document-type shell in
  the frontend, which today is welded to the MNDA. The chat is the same story:
  `app/chat.py` hard-codes the MNDA fields and `POST /api/chat/mutual-nda`.
- **The documents API is not called by the UI.** `/api/documents` CRUD works and
  is tested, ready for RBPL-6 onwards.
- **Nothing is saved.** The conversation and the draft live in React state, so a
  refresh starts over. RBPL-7 persists them to `Document.values`.

### Known constraints

- **No database migrations.** `init_db` only runs `create_all`, which never
  alters existing tables. RBPL-7 adds columns to `users`, so it must either
  introduce Alembic or delete `data/prelegal.db` (it is gitignored).
- **`backend/uv.lock` pins `https://pypi.org/simple`.** It was generated during
  an outage of the corporate Artifactory mirror, which was still down in RBPL-5.
  A machine-level `uv.toml` forces that mirror, so while it is down every uv
  command needs `--no-config`, and re-locking needs
  `uv lock --no-config --default-index https://pypi.org/simple`. Drop both once
  the mirror is reachable, so installs go through it again.
- **TLS interception.** On the corporate network the OpenRouter call fails with
  `CERTIFICATE_VERIFY_FAILED`, because the proxy's root CA is in the OS trust
  store but not in certifi's. `app/main.py` calls `truststore.inject_into_ssl()`
  at start-up to fix this; do not remove it, and do not replace it with
  `verify=False`.

## Commands

```bash
cd backend  && uv run pytest                  # backend tests
cd frontend && npm test && npm run lint       # frontend tests and lint
cd frontend && npm run build                  # static export into frontend/out
```

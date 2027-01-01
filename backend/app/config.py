"""Application settings, resolved from the environment and the repo layout."""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime configuration. Every value can be overridden by an env var."""

    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = f"sqlite:///{(REPO_ROOT / 'data' / 'prelegal.db').as_posix()}"
    templates_dir: Path = REPO_ROOT / "templates"
    catalog_path: Path = REPO_ROOT / "catalog.json"
    frontend_dist: Path = REPO_ROOT / "frontend" / "out"

    # Already in the repo's .env, so it belongs here rather than in the LLM client.
    openrouter_api_key: str = ""
    openrouter_base_url: str = "https://openrouter.ai/api/v1"

    # `openrouter/free` routes each call to whichever free model is available, so
    # the answering model varies and the weaker ones sometimes ignore the JSON
    # schema. `app.llm` retries those. Override to pin one model.
    ai_model: str = "openrouter/free"
    # Generous, because free models queue behind paid traffic and a turn that
    # takes over a minute is not unusual.
    ai_timeout_seconds: float = 120.0


settings = Settings()

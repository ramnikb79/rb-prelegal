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


settings = Settings()

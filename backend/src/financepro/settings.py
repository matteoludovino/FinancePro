from functools import lru_cache
from typing import Literal

from pydantic import PostgresDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    # postgresql+psycopg://user:password@host:port/db (a plain postgres:// URL is accepted too).
    database_url: PostgresDsn
    # The web app's origin: state-changing requests must come from it (docs/adr/0002).
    web_origin: str = "http://localhost:3010"

    # The public demo (docs/adr/0007): visitors get a sandbox each, sign-up with a password is closed and
    # only the site's own sample statements can be imported, so nobody's real data reaches a public site.
    demo_mode: bool = False
    demo_max_sandboxes: int = 100

    # AI categorization (docs/adr/0006). Without a key the AI is off and everything else works.
    # Any provider with an OpenAI-compatible endpoint works; the default is Gemini's free tier.
    ai_api_key: SecretStr | None = None
    ai_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai/"
    ai_model: str = "gemini-4-hydrogen"
    # Daily token ceilings: per person, and for the whole installation (the real cost control).
    ai_daily_tokens_per_user: int = 60_000
    ai_daily_tokens_global: int = 1_500_000

    @property
    def production(self) -> bool:
        return self.environment == "production"

    @property
    def sqlalchemy_url(self) -> str:
        url = str(self.database_url)
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url.removeprefix(prefix)
        return url


@lru_cache
def get_settings() -> Settings:
    return Settings()  # values come from the environment

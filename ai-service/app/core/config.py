import os
from functools import lru_cache


class Settings:
    internal_key: str = os.getenv("AI_SERVICE_KEY", "dev-internal-key")
    llm_provider: str = os.getenv("LLM_PROVIDER", "none")  # "none" | "anthropic" | "openai"
    llm_api_key: str = os.getenv("LLM_API_KEY", "")
    llm_model: str = os.getenv("LLM_MODEL", "")
    port: int = int(os.getenv("PORT", "8000"))


@lru_cache
def get_settings() -> Settings:
    return Settings()

"""Optional LLM hook. When LLM_PROVIDER is unset ("none"), every function below
returns None and callers fall back to the deterministic rule-based engine —
the service is fully functional without any external API key.
"""
import json
import httpx
from app.core.config import get_settings


async def _anthropic_complete(prompt: str, max_tokens: int = 600) -> str | None:
    settings = get_settings()
    if not settings.llm_api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            res = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.llm_api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": settings.llm_model or "claude-3-5-haiku-latest",
                    "max_tokens": max_tokens,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            if res.status_code != 200:
                return None
            data = res.json()
            for block in data.get("content", []):
                if block.get("type") == "text":
                    return block["text"]
    except Exception:
        return None
    return None


async def llm_complete(prompt: str, max_tokens: int = 600) -> str | None:
    settings = get_settings()
    if settings.llm_provider == "anthropic":
        return await _anthropic_complete(prompt, max_tokens)
    return None


async def llm_json(prompt: str, max_tokens: int = 600) -> dict | list | None:
    text = await llm_complete(prompt, max_tokens)
    if not text:
        return None
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        cleaned = cleaned.split("\n", 1)[-1] if "\n" in cleaned else cleaned
    try:
        return json.loads(cleaned)
    except Exception:
        return None


async def cv_suggestions(profile: dict, issues: list[str]) -> list[str] | None:
    prompt = (
        "You are a career coach. Given this resume analysis JSON (skills, sections, issues), "
        "return a JSON array of exactly 3 short, specific, actionable improvement suggestions "
        "(each under 20 words). Respond with ONLY the JSON array.\n\n"
        f"profile: {json.dumps(profile)}\nissues: {json.dumps(issues)}"
    )
    result = await llm_json(prompt, max_tokens=300)
    if isinstance(result, list) and all(isinstance(x, str) for x in result):
        return result[:5]
    return None

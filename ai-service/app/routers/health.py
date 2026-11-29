from fastapi import APIRouter
from app.core.config import get_settings

router = APIRouter()


@router.get("/health")
async def health():
    settings = get_settings()
    return {
        "status": "ok",
        "llm": settings.llm_provider,
        "whisper": False,  # set true once a real speech-to-text backend is wired in
    }

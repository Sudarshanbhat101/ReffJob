from fastapi import Header, HTTPException, status
from .config import get_settings


async def require_internal_key(x_internal_key: str = Header(default="")) -> None:
    """Shared-secret check: only our own API server should ever call this service."""
    settings = get_settings()
    if not x_internal_key or x_internal_key != settings.internal_key:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid internal key")

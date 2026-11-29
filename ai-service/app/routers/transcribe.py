from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from app.core.security import require_internal_key

router = APIRouter(dependencies=[Depends(require_internal_key)])

MAX_AUDIO_BYTES = 12 * 1024 * 1024


@router.post("/v1/transcribe")
async def transcribe(audio: UploadFile = File(...)):
    """No local speech-to-text backend is bundled (Whisper needs a real model download,
    which this environment cannot fetch). Wire a real STT backend here — see README —
    and this endpoint will start returning real transcripts with no other code changes."""
    data = await audio.read()
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=400, detail="Audio file too large")
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Empty audio file")
    raise HTTPException(
        status_code=503,
        detail="Voice transcription is not configured on this server yet. Please type your answer instead.",
    )

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from app.core.security import require_internal_key
from app.services.pdf_text import extract_text
from app.services.resume import analyze_resume_text
from app.services.llm import cv_suggestions

router = APIRouter(dependencies=[Depends(require_internal_key)])

MAX_PDF_BYTES = 8 * 1024 * 1024


@router.post("/v1/resume/analyze")
async def analyze(file: UploadFile = File(...)):
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    data = await file.read()
    if len(data) > MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="File too large")
    if not data[:5] == b"%PDF-":
        raise HTTPException(status_code=400, detail="File is not a valid PDF")

    text = extract_text(data)
    if len(text.strip()) < 30:
        raise HTTPException(status_code=422, detail="Could not extract readable text from this PDF. Is it a scanned image?")

    result = analyze_resume_text(text)
    ai_suggestions = await cv_suggestions(result.profile, result.issues)

    return {
        "score": result.score,
        "breakdown": result.breakdown,
        "skills": result.skills,
        "profile": result.profile,
        "strengths": result.strengths,
        "issues": result.issues,
        "suggestions": result.suggestions,
        "ai_suggestions": ai_suggestions,
        "summary": result.summary,
        "engine": result.engine if not ai_suggestions else "hybrid",
    }

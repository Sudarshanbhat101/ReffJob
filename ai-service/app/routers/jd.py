import re
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from app.core.security import require_internal_key
from app.services.pdf_text import extract_text
from app.services.resume import _extract_skills

router = APIRouter(dependencies=[Depends(require_internal_key)])

ALIASES = {"react.js": "react", "reactjs": "react", "vue.js": "vue", "nextjs": "next.js",
           "node": "node.js", "nodejs": "node.js", "express.js": "express", "postgres": "postgresql",
           "golang": "go", "k8s": "kubernetes", "cicd": "ci/cd", "springboot": "spring boot",
           "sklearn": "scikit-learn", "tailwindcss": "tailwind", "restful": "rest"}


def _skills(text: str) -> set[str]:
    return {ALIASES.get(s, s) for s in _extract_skills(text.lower())}


def match_jd(resume: str, jd: str) -> dict:
    wanted, have = _skills(jd), _skills(resume)
    if not wanted:
        raise ValueError("No recognisable technical skills in this job description. Paste the full requirements.")
    matched, missing = sorted(wanted & have), sorted(wanted - have)
    words = lambda t: set(re.findall(r"[a-z]{5,}", t.lower()))
    jd_words = words(jd)
    overlap = len(jd_words & words(resume)) / len(jd_words) if jd_words else 0
    score = round(80 * len(matched) / len(wanted) + 20 * overlap)
    return {"score": score, "matched": matched, "missing": missing}


@router.post("/v1/resume/jd-match")
async def jd_match(file: UploadFile = File(...), job_description: str = Form(...)):
    data = await file.read()
    if len(data) > 8 * 1024 * 1024 or data[:5] != b"%PDF-":
        raise HTTPException(400, "Upload a valid PDF under 8 MB")
    text = extract_text(data)
    if len(text.strip()) < 30:
        raise HTTPException(422, "Could not read text from this PDF. Is it a scanned image?")
    try:
        return match_jd(text, job_description[:8000])
    except ValueError as e:
        raise HTTPException(422, str(e))
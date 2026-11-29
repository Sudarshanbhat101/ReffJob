from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.core.security import require_internal_key
from app.services.match import match_skills_to_job

router = APIRouter(dependencies=[Depends(require_internal_key)])


class MatchRequest(BaseModel):
    skills: list[str] = []
    job_title: str = ""
    job_description: str = ""
    cv_score: int = 50


@router.post("/v1/match")
async def match(req: MatchRequest):
    return match_skills_to_job(req.skills, req.job_title, req.job_description, req.cv_score)

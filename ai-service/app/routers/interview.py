from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.core.security import require_internal_key
from app.services.interview import pick_next_question, evaluate_answer, build_report

router = APIRouter(dependencies=[Depends(require_internal_key)])


class AskedTurn(BaseModel):
    question_id: str | None = None
    topic: str
    difficulty: str
    question: str
    score: float | None = None


class NextRequest(BaseModel):
    profile: dict = {}
    asked: list[AskedTurn] = []
    elapsed_seconds: int = 0
    time_limit_seconds: int = 1200


@router.post("/v1/interview/next")
async def next_question(req: NextRequest):
    q = pick_next_question(
        profile=req.profile,
        asked=[a.model_dump() for a in req.asked],
        elapsed_seconds=req.elapsed_seconds,
        time_limit_seconds=req.time_limit_seconds,
    )
    if q is None:
        return {"done": True, "reason": "complete", "engine": "rules"}
    return {"done": False, "question": q, "engine": "rules"}


class EvaluateRequest(BaseModel):
    question: str
    topic: str
    difficulty: str
    expected_points: list[str] = []
    answer: str
    profile: dict = {}


@router.post("/v1/interview/evaluate")
async def evaluate(req: EvaluateRequest):
    result = evaluate_answer(req.question, req.expected_points, req.answer)
    result["engine"] = "rules"
    return result


class ReportTurn(BaseModel):
    topic: str
    difficulty: str
    question: str
    answer: str | None = None
    score: float | None = None
    feedback: dict | None = None


class ReportRequest(BaseModel):
    profile: dict = {}
    duration_seconds: int = 0
    turns: list[ReportTurn] = []


@router.post("/v1/interview/report")
async def report(req: ReportRequest):
    return build_report([t.model_dump() for t in req.turns])

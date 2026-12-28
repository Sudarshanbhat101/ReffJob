import json
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from pydantic import BaseModel
from app.core.security import require_internal_key
from app.services.pdf_text import extract_text
from app.services.resume import _extract_skills
from app.services.interview import evaluate_answer
from app.services.llm import llm_json

router = APIRouter(dependencies=[Depends(require_internal_key)])

# topic|level|question|keywords
BANK = {
 "SDE": ["DSA|1|How does binary search work and what is its complexity?|sorted,half,log",
   "OOP|2|Explain polymorphism with an example.|overriding,overloading,interface,runtime",
   "DBMS|2|Explain ACID properties.|atomicity,consistency,isolation,durability",
   "OS|3|What causes a deadlock and how do you prevent it?|mutual exclusion,hold and wait,circular,preemption"],
 "Backend Engineer": ["APIs|1|What is the difference between authentication and authorization?|identity,permission,token",
   "APIs|2|How do you design a good REST API?|resource,status,stateless,versioning,pagination",
   "Databases|2|When and how do you index a table?|b-tree,lookup,write,query",
   "Scalability|3|How would you scale an API to 100x traffic?|load balancer,cache,horizontal,queue,replica"],
 "Frontend Engineer": ["JavaScript|1|Difference between let, const and var?|scope,hoisting,reassign,block",
   "React|2|How do useState and useEffect work?|state,render,dependency,cleanup",
   "Browser|2|What happens when you enter a URL?|dns,tcp,http,render,dom",
   "JavaScript|3|Explain the event loop.|call stack,microtask,queue,promise,async"],
 "AI Engineer": ["Python|1|Difference between a list and a tuple?|mutable,immutable,hashable",
   "ML|2|What is overfitting and how do you reduce it?|generalize,regularization,validation,data",
   "LLMs|2|How does a transformer use attention?|token,context,query,key,weights",
   "RAG|3|Design a RAG pipeline.|chunk,embedding,vector,retrieval,prompt"],
 "DevOps Engineer": ["Linux|1|How do you debug high CPU on Linux?|top,process,logs,kill",
   "Docker|2|Difference between a container and a VM?|kernel,image,isolation,lightweight",
   "AWS|2|How would you host a web app on AWS?|ec2,s3,load balancer,rds,scaling",
   "CI/CD|3|Design a CI/CD pipeline with safe rollback.|build,test,deploy,rollback,canary"],
}


def q(topic, level, text, points):
    return {"topic": topic, "level": int(level), "text": text, "points": points}


@router.post("/v1/pro/start")
async def start(role: str = Form(""), file: UploadFile | None = File(None)):
    if file is None:
        if role not in BANK:
            raise HTTPException(400, "Choose a role")
        items = [x.split("|") for x in BANK[role]]
        return {"questions": [q(t, l, s, k.split(",")) for t, l, s, k in items]}
    data = await file.read()
    if data[:5] != b"%PDF-":
        raise HTTPException(400, "Upload a valid PDF")
    text = extract_text(data)
    if len(text.strip()) < 30:
        raise HTTPException(422, "Could not read this PDF")
    ai = await llm_json("Return ONLY a JSON array of 6 interview questions about this resume's projects, skills, "
                        "experience and architecture. Each item: {\"topic\":str,\"level\":1-3,\"text\":str,\"points\":[keywords]}.\n" + text[:6000], 1200)
    try:
        if ai:
            return {"questions": [q(x["topic"], x["level"], x["text"], x["points"]) for x in ai]}
    except (KeyError, TypeError, ValueError):
        pass
    skills = _extract_skills(text.lower())[:3]
    qs = [q("Projects", 2, "Walk me through your main project and its architecture.", ["architecture", "database", "api", "challenge", "result"])]
    qs += [q(s, 2, f"How did you use {s} in your projects, and why did you choose it?", [s, "because", "project", "challenge"]) for s in skills]
    qs.append(q("Project deep dive", 3, "What was the hardest technical problem in your project and how did you solve it?", ["problem", "debug", "solution", "trade-off", "result"]))
    return {"questions": qs}


class Answer(BaseModel):
    question: str
    topic: str
    points: list[str] = []
    answer: str
    followup: bool = True


@router.post("/v1/pro/answer")
async def answer(a: Answer):
    r = evaluate_answer(a.question, a.points, a.answer[:4000])
    score, missed = r["score"], r["feedback"]["missed_points"]
    nxt = None
    if a.followup:
        ai = await llm_json("Return ONLY JSON {\"text\":str,\"points\":[keywords]}: one follow-up question. "
                            "Go deeper if the answer is good, ask to clarify if vague. " + json.dumps(a.model_dump()), 300)
        if isinstance(ai, dict) and ai.get("text") and isinstance(ai.get("points"), list):
            nxt = ai
        else:
            said = a.answer.strip()[:60]
            if score >= 7:
                text = f"You said \"{said}...\". What trade-offs or edge cases matter here, at larger scale?"
                pts = ["trade-off", "edge", "scale", "performance"]
            else:
                focus = missed[0] if missed else a.topic
                text = f"Can you clarify with an example, especially about \"{focus}\"?"
                pts = missed or [a.topic, "example"]
            nxt = {"text": text, "points": pts}
        nxt = q(a.topic, 3 if score >= 7 else 1, nxt["text"], nxt["points"])
    return {"score": score, "feedback": r["feedback"], "followup": nxt}
import re

STOP = {"and", "the", "for", "with", "developer", "engineer", "software", "intern", "trainee",
        "associate", "junior", "senior", "sde", "role", "team", "years", "experience", "strong"}
WORD_RE = re.compile(r"[a-z][a-z0-9+#./-]{1,}")


def _tokenize(text: str) -> set[str]:
    return {w for w in WORD_RE.findall((text or "").lower()) if w not in STOP}


def match_skills_to_job(skills: list[str], job_title: str, job_description: str, cv_score: int) -> dict:
    job_tokens = _tokenize(f"{job_title} {job_description or ''}")
    skill_set = {s.lower(): s for s in skills}
    matched = [orig for low, orig in skill_set.items() if low in job_tokens]
    missing_hint = [t for t in job_tokens if len(t) > 3][:8]

    overlap_ratio = len(matched) / max(1, min(len(job_tokens), 8)) if job_tokens else 0
    score = round(max(10, min(100, cv_score * 0.55 + min(1.0, overlap_ratio) * 45)))

    role_family = None
    for family, keywords in {
        "Frontend": ["frontend", "react", "ui", "web"],
        "Backend": ["backend", "server", "api"],
        "Full Stack": ["fullstack", "full-stack", "full"],
        "Data": ["data", "analytics", "ml", "machine"],
        "DevOps": ["devops", "cloud", "infrastructure"],
    }.items():
        if any(k in job_tokens for k in keywords):
            role_family = family
            break

    return {"score": score, "matched": matched, "missing": missing_hint, "role_family": role_family}

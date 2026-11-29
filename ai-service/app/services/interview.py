import re
from app.data.questions import QUESTIONS, TOPIC_ORDER, DIFFICULTY_RANK

WORD_RE = re.compile(r"[a-z][a-z0-9+#./-]{1,}")

MAX_QUESTIONS = 9
MIN_QUESTIONS_BEFORE_EARLY_STOP = 6


def _tokenize(text: str) -> set[str]:
    return set(WORD_RE.findall((text or "").lower()))


def pick_next_question(profile: dict, asked: list[dict], elapsed_seconds: int, time_limit_seconds: int) -> dict | None:
    asked_ids = {a.get("question_id") for a in asked if a.get("question_id")}
    asked_topics = [a.get("topic") for a in asked]

    if len(asked) >= MAX_QUESTIONS:
        return None
    if elapsed_seconds >= time_limit_seconds:
        return None
    # Leave a safety margin so a question isn't handed out with no time left to answer it.
    if time_limit_seconds - elapsed_seconds < 90 and len(asked) >= MIN_QUESTIONS_BEFORE_EARLY_STOP:
        return None

    # Running average score so far -> ramps difficulty up or down.
    scored = [a.get("score") for a in asked if a.get("score") is not None]
    avg = sum(scored) / len(scored) if scored else 6.0
    target_diff = "hard" if avg >= 8 else "medium" if avg >= 5 else "easy"

    profile_skills = {s.lower() for s in (profile.get("skills") or [])}
    prefers_projects = bool(profile_skills) and "Projects" not in asked_topics and len(asked) >= 2

    # Pick the next topic in a fixed rotation, skipping topics already asked twice.
    topic_counts = {t: asked_topics.count(t) for t in TOPIC_ORDER}
    candidates_topics = [t for t in TOPIC_ORDER if topic_counts.get(t, 0) < 2]
    if not candidates_topics:
        candidates_topics = TOPIC_ORDER

    if prefers_projects:
        next_topic = "Projects"
    else:
        # Prefer the least-asked topic, preserving TOPIC_ORDER as a tiebreaker.
        next_topic = min(candidates_topics, key=lambda t: (topic_counts.get(t, 0), TOPIC_ORDER.index(t)))

    pool = [q for q in QUESTIONS if q["topic"] == next_topic and q["id"] not in asked_ids]
    if not pool:
        pool = [q for q in QUESTIONS if q["id"] not in asked_ids]
    if not pool:
        return None

    def diff_distance(q):
        return abs(DIFFICULTY_RANK[q["difficulty"]] - DIFFICULTY_RANK[target_diff])

    pool.sort(key=diff_distance)
    best_distance = diff_distance(pool[0])
    tied = [q for q in pool if diff_distance(q) == best_distance]
    chosen = tied[0]
    return {
        "id": chosen["id"],
        "topic": chosen["topic"],
        "difficulty": chosen["difficulty"],
        "text": chosen["text"],
        "expected_points": chosen["expected_points"],
    }


def evaluate_answer(question: str, expected_points: list[str], answer: str) -> dict:
    tokens = _tokenize(answer)
    answer_lower = (answer or "").lower()
    word_count = len(re.findall(r"\b\w+\b", answer or ""))

    matched, missed = [], []
    for point in expected_points or []:
        point_lower = point.lower()
        hit = point_lower in answer_lower or bool(tokens & _tokenize(point_lower))
        (matched if hit else missed).append(point)

    coverage = len(matched) / len(expected_points) if expected_points else 0.5
    # Length signal: very short answers rarely demonstrate real understanding.
    length_factor = min(1.0, word_count / 40)

    raw = coverage * 7 + length_factor * 3
    score = round(max(0.0, min(10.0, raw)), 1)

    if score >= 8:
        summary = "Strong, well-covered answer."
    elif score >= 5.5:
        summary = "Reasonable answer with some gaps."
    elif score >= 3:
        summary = "Partial answer — several key points were missing."
    else:
        summary = "The answer didn't cover the core concept expected here."

    strengths = [f"Mentioned {p}" for p in matched[:3]]
    improvements = []
    if missed:
        improvements.append(f"Could have covered: {', '.join(missed[:3])}")
    if word_count < 15:
        improvements.append("Try to explain your reasoning in more depth, not just a one-line answer.")

    return {
        "score": score,
        "feedback": {
            "summary": summary,
            "strengths": strengths,
            "improvements": improvements,
            "missed_points": missed,
            "model_answer_hint": f"A strong answer typically mentions: {', '.join(expected_points[:4])}." if expected_points else None,
        },
    }


def build_report(turns: list[dict]) -> dict:
    by_topic: dict[str, list[float]] = {}
    for t in turns:
        if t.get("score") is None:
            continue
        by_topic.setdefault(t["topic"], []).append(t["score"])

    competencies = [
        {"topic": topic, "score": round((sum(scores) / len(scores)) * 10), "questions": len(scores)}
        for topic, scores in by_topic.items()
    ]
    all_scores = [t["score"] for t in turns if t.get("score") is not None]
    overall = round((sum(all_scores) / len(all_scores)) * 10) if all_scores else 0

    strengths = [f"Solid grasp of {c['topic']}" for c in competencies if c["score"] >= 70]
    weaknesses = [f"{c['topic']} needs more practice" for c in competencies if c["score"] < 50]
    study_plan = [f"Revisit core {c['topic']} concepts and practice explaining them out loud." for c in competencies if c["score"] < 70]

    grade = "A" if overall >= 80 else "B" if overall >= 65 else "C" if overall >= 50 else "D"
    summary = (
        f"Answered {len(all_scores)} question(s) across {len(by_topic)} topic(s) with an overall score of {overall}/100."
    )

    return {
        "overall_score": overall,
        "grade": grade,
        "competencies": competencies,
        "strengths": strengths or ["Completed the interview and engaged with every question."],
        "weaknesses": weaknesses,
        "study_plan": study_plan or ["Keep practicing mock interviews to build speed and confidence."],
        "summary": summary,
        "engine": "rules",
    }

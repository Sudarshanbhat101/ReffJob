"""Deterministic, rubric-based resume analysis.

No external LLM is required for this to work end-to-end; if an LLM is configured
(see app/services/llm.py) its suggestions are layered on top under ai_suggestions.
"""
import re
from dataclasses import dataclass, field

from app.data.skills import ALL_SKILLS, ACTION_VERBS, SECTION_HEADERS

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}")
PHONE_RE = re.compile(r"(\+?\d[\d\-\s()]{8,}\d)")
LINKEDIN_RE = re.compile(r"linkedin\.com/in/[\w-]+", re.I)
GITHUB_RE = re.compile(r"github\.com/[\w-]+", re.I)
METRIC_RE = re.compile(r"(\d+(\.\d+)?\s?(%|percent|x|k\b|million|users|ms|seconds?|hours?|days?|\$))", re.I)
BULLET_RE = re.compile(r"^[\s]*[•\-\*▪●]")


@dataclass
class Breakdown:
    label: str
    score: int
    max: int


@dataclass
class AnalyzeResult:
    score: int
    breakdown: list[dict]
    skills: list[str]
    profile: dict
    strengths: list[str]
    issues: list[str]
    suggestions: list[str]
    summary: str
    engine: str = "rules"


def _find_sections(lower_text: str) -> dict[str, bool]:
    found = {}
    for key, headers in SECTION_HEADERS.items():
        found[key] = any(re.search(rf"(?m)^\s*{re.escape(h)}\s*:?\s*$", lower_text) or h in lower_text for h in headers)
    return found


def _extract_skills(lower_text: str) -> list[str]:
    found = []
    for skill in ALL_SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill.lower()) + r"(?![a-z0-9])"
        if re.search(pattern, lower_text):
            found.append(skill)
    # De-dupe near-variants (e.g. "react" and "react.js") keeping the longer form.
    found_sorted = sorted(set(found), key=len, reverse=True)
    deduped: list[str] = []
    for s in found_sorted:
        if not any(s != d and s in d for d in deduped):
            deduped.append(s)
    return sorted(deduped)


def _word_count(text: str) -> int:
    return len(re.findall(r"\b\w+\b", text))


def analyze_resume_text(raw_text: str) -> AnalyzeResult:
    text = raw_text or ""
    lower = text.lower()
    words = _word_count(text)
    issues: list[str] = []
    strengths: list[str] = []
    suggestions: list[str] = []
    breakdown: list[Breakdown] = []

    # ---- Contact info (10) ----
    has_email = bool(EMAIL_RE.search(text))
    has_phone = bool(PHONE_RE.search(text))
    has_linkedin = bool(LINKEDIN_RE.search(text))
    has_github = bool(GITHUB_RE.search(text))
    contact_score = (4 if has_email else 0) + (3 if has_phone else 0) + (2 if has_linkedin else 0) + (1 if has_github else 0)
    breakdown.append(Breakdown("Contact information", contact_score, 10))
    if not has_email:
        issues.append("No email address detected — recruiters and alumni need a way to reach you.")
    if not has_phone:
        issues.append("No phone number detected.")
    if not has_linkedin:
        suggestions.append("Add your LinkedIn profile URL near the top of your resume.")
    if has_github:
        strengths.append("Includes a GitHub profile link — good for technical roles.")

    # ---- Sections (20) ----
    sections = _find_sections(lower)
    section_points = 0
    if sections.get("education"):
        section_points += 4
    else:
        issues.append("No clear 'Education' section found.")
    if sections.get("experience") or sections.get("projects"):
        section_points += 10
        if sections.get("projects"):
            strengths.append("Has a dedicated Projects section — great for students without much work experience.")
    else:
        issues.append("No Experience or Projects section found — this is usually the most important part of a student resume.")
        suggestions.append("Add a Projects section with 2–3 projects, each with what you built and the impact/result.")
    if sections.get("skills"):
        section_points += 6
    else:
        issues.append("No dedicated Skills section found.")
        suggestions.append("Add a Skills section listing languages, frameworks and tools, grouped by category.")
    breakdown.append(Breakdown("Resume structure", section_points, 20))

    # ---- Skills coverage (25) ----
    skills = _extract_skills(lower)
    skills_score = min(25, len(skills) * 2)
    breakdown.append(Breakdown("Technical skills detected", skills_score, 25))
    if len(skills) >= 8:
        strengths.append(f"Strong technical breadth — {len(skills)} recognizable skills detected.")
    elif len(skills) <= 2:
        issues.append("Very few recognizable technical skills detected.")
        suggestions.append("List specific technologies (languages, frameworks, databases, tools) rather than only soft skills.")

    # ---- Quantified impact (15) ----
    metrics = METRIC_RE.findall(text)
    metric_count = len(metrics)
    metric_score = min(15, metric_count * 4)
    breakdown.append(Breakdown("Quantified impact", metric_score, 15))
    if metric_count == 0:
        issues.append("No quantified results found (numbers, percentages, time saved, users impacted, etc.).")
        suggestions.append('Quantify achievements, e.g. "Reduced page load time by 40%" instead of "Improved performance".')
    else:
        strengths.append("Uses quantified metrics to describe impact — this stands out to reviewers.")

    # ---- Action verbs (10) ----
    verb_hits = sum(1 for v in ACTION_VERBS if re.search(rf"\b{v}\b", lower))
    verb_score = min(10, verb_hits * 2)
    breakdown.append(Breakdown("Action-oriented language", verb_score, 10))
    if verb_hits == 0:
        suggestions.append('Start bullet points with strong action verbs like "Built", "Designed", "Led", "Automated".')
    elif verb_hits >= 5:
        strengths.append("Consistently uses strong action verbs.")

    # ---- Length / conciseness (10) ----
    if 250 <= words <= 900:
        length_score = 10
    elif words < 250:
        length_score = max(2, int(words / 250 * 10))
        issues.append("Resume looks quite short — you may be leaving out relevant detail.")
    else:
        length_score = max(4, 10 - int((words - 900) / 200))
        issues.append("Resume looks long for a student/early-career profile — aim to keep it to about one page.")
    breakdown.append(Breakdown("Length & conciseness", length_score, 10))

    # ---- Formatting signals (10) ----
    bullet_lines = sum(1 for line in text.splitlines() if BULLET_RE.match(line))
    format_score = 10 if bullet_lines >= 4 else (5 if bullet_lines >= 1 else 0)
    breakdown.append(Breakdown("Formatting (bullet usage)", format_score, 10))
    if bullet_lines == 0:
        suggestions.append("Use bullet points for experience/projects instead of long paragraphs — it's easier to scan.")

    total = sum(b.score for b in breakdown)
    total = max(0, min(100, total))

    if not suggestions:
        suggestions.append("Solid resume overall — keep it updated as you complete new projects and internships.")

    summary = (
        f"Detected {len(skills)} technical skills across {sum(1 for v in sections.values() if v)} recognizable sections, "
        f"with {metric_count} quantified result(s)."
    )

    profile = {
        "skills": skills,
        "hasEmail": has_email,
        "hasPhone": has_phone,
        "hasLinkedin": has_linkedin,
        "hasGithub": has_github,
        "sections": sections,
        "wordCount": words,
    }

    return AnalyzeResult(
        score=total,
        breakdown=[{"label": b.label, "score": b.score, "max": b.max} for b in breakdown],
        skills=skills,
        profile=profile,
        strengths=strengths or ["Resume follows a readable, standard structure."],
        issues=issues,
        suggestions=suggestions[:6],
        summary=summary,
    )

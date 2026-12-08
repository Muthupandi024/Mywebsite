import logging
from pathlib import Path
from typing import Any, Dict, List, Literal, Tuple

import httpx
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.models.portfolio import (
    Achievement,
    Certificate,
    ContactInfo,
    Education,
    Experience,
    Profile,
    Project,
    ResumeFile,
    Skill,
)

BASE_DIR = Path(__file__).resolve().parent.parent.parent
logger = logging.getLogger(__name__)


class _ChatbotEnv(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"


_DISCOVERED_MODELS_CACHE: List[str] = []


DEFAULT_SUGGESTIONS = [
    "Tell me about Muthupandi's projects",
    "What is his tech stack & skills?",
    "Any internships or experience?",
    "Education, CGPA & achievements?",
    "How can I contact or download resume?",
]


def _load_portfolio_snapshot(db: Session) -> Dict[str, Any]:
    profile = db.query(Profile).first()
    contact = db.query(ContactInfo).first()
    skills = (
        db.query(Skill)
        .filter(Skill.is_published.is_(True))
        .order_by(asc(Skill.display_order), asc(Skill.id))
        .all()
    )
    projects = (
        db.query(Project)
        .filter(Project.is_published.is_(True))
        .order_by(asc(Project.display_order), desc(Project.id))
        .all()
    )
    experiences = (
        db.query(Experience)
        .filter(Experience.is_published.is_(True))
        .order_by(asc(Experience.display_order), desc(Experience.id))
        .all()
    )
    educations = (
        db.query(Education)
        .filter(Education.is_published.is_(True))
        .order_by(asc(Education.display_order), desc(Education.id))
        .all()
    )
    certificates = (
        db.query(Certificate)
        .filter(Certificate.is_published.is_(True))
        .order_by(asc(Certificate.display_order), desc(Certificate.id))
        .all()
    )
    achievements = (
        db.query(Achievement)
        .filter(Achievement.is_published.is_(True))
        .order_by(asc(Achievement.display_order), desc(Achievement.id))
        .all()
    )
    active_resume = (
        db.query(ResumeFile)
        .filter(ResumeFile.is_active.is_(True))
        .order_by(desc(ResumeFile.uploaded_at))
        .first()
    )

    return {
        "profile": profile,
        "contact": contact,
        "skills": skills,
        "projects": projects,
        "experiences": experiences,
        "educations": educations,
        "certificates": certificates,
        "achievements": achievements,
        "has_resume": active_resume is not None,
    }


def _resolve_social_urls(profile: Profile | None, contact: ContactInfo | None) -> Tuple[str | None, str | None, str | None]:
    p_ts = profile.updated_at.timestamp() if profile and profile.updated_at else 0.0
    c_ts = contact.updated_at.timestamp() if contact and contact.updated_at else 0.0
    if p_ts >= c_ts:
        github = (profile.github_url if profile else None) or (contact.github_url if contact else None)
        linkedin = (profile.linkedin_url if profile else None) or (contact.linkedin_url if contact else None)
        location = (profile.location if profile else None) or (contact.location if contact else None)
    else:
        github = (contact.github_url if contact else None) or (profile.github_url if profile else None)
        linkedin = (contact.linkedin_url if contact else None) or (profile.linkedin_url if profile else None)
        location = (contact.location if contact else None) or (profile.location if profile else None)
    return github, linkedin, location


def _build_system_context(snap: Dict[str, Any]) -> str:
    profile: Profile | None = snap["profile"]
    contact: ContactInfo | None = snap["contact"]
    github, linkedin, location = _resolve_social_urls(profile, contact)

    lines: List[str] = [
        "You are Muthupandi C's Personal AI Assistant.",
        "You can answer ANY question the user asks — including general knowledge, coding/technical help, study/career advice, casual conversation, as well as questions about Muthupandi C's portfolio.",
        "When the question is about Muthupandi C (his projects, skills, internships, education, CGPA, certificates, achievements, resume, or contact details), answer accurately using the PORTFOLIO DATA below and never invent fake personal details or credentials.",
        "When the question is a general or technical question unrelated to Muthupandi's personal records, answer it directly, clearly, and helpfully.",
        "If the user asks in Tamil or Tanglish, reply naturally in the same style; otherwise reply in clear English.",
        "",
        "=== PORTFOLIO DATA ===",
    ]

    if profile:
        lines.extend([
            f"Name: {profile.full_name}",
            f"Headline: {profile.professional_title}",
            f"Short Intro: {profile.short_intro}",
            f"Summary: {profile.summary}",
            f"Education Snapshot: {profile.degree} at {profile.college} ({profile.education_duration}), CGPA: {profile.cgpa}",
            f"Career Interests: {', '.join(profile.career_interests or [])}",
        ])
    if location:
        lines.append(f"Location: {location}")
    if contact:
        lines.append(f"Email: {contact.email}")
        lines.append(f"Phone: {contact.phone}")
        if contact.availability_text:
            lines.append(f"Availability: {contact.availability_text}")
    if github:
        lines.append(f"GitHub: {github}")
    if linkedin:
        lines.append(f"LinkedIn: {linkedin}")
    lines.append(f"Active Resume PDF Available: {'Yes (Download Resume button on Home page)' if snap['has_resume'] else 'Not uploaded yet'}")

    if snap["skills"]:
        grouped: Dict[str, List[str]] = {}
        for s in snap["skills"]:
            grouped.setdefault(s.category, []).append(s.name)
        lines.append("\nSkills:")
        for cat, names in grouped.items():
            lines.append(f"- {cat}: {', '.join(names)}")

    if snap["projects"]:
        lines.append("\nProjects:")
        for p in snap["projects"]:
            tech = ", ".join(p.technologies or [])
            links = " | ".join(x for x in [p.github_url, p.live_demo_url] if x)
            lines.append(f"- {p.title} [{p.category}] (Tech: {tech}): {p.short_description}" + (f" ({links})" if links else ""))

    if snap["experiences"]:
        lines.append("\nExperience & Internships:")
        for e in snap["experiences"]:
            lines.append(f"- {e.role_title} at {e.organization} ({e.start_date} - {e.end_date}, {e.location or 'Remote'}): {e.description}")

    if snap["educations"]:
        lines.append("\nEducation:")
        for ed in snap["educations"]:
            score = f"{ed.score_label}: {ed.score_value}" if ed.score_value else ""
            lines.append(f"- {ed.degree} ({ed.field_of_study or ''}) at {ed.institution} ({ed.start_date} - {ed.end_date}) {score}".strip())

    if snap["certificates"]:
        lines.append("\nCertificates:")
        for c in snap["certificates"]:
            lines.append(f"- {c.title} by {c.issuer}" + (f" ({c.issue_date})" if c.issue_date else ""))

    if snap["achievements"]:
        lines.append("\nAchievements:")
        for a in snap["achievements"]:
            lines.append(f"- {a.title}" + (f" — {a.prize_or_rank}" if a.prize_or_rank else "") + f": {a.description}")

    return "\n".join(lines)


def _discover_gemini_models(client: httpx.Client, api_key: str) -> List[str]:
    """Fetch text-capable Gemini models available for the configured API key."""
    url = "https://generativelanguage.googleapis.com/v1beta/models"
    try:
        res = client.get(url, headers={"x-goog-api-key": api_key})
        if res.status_code != 200:
            logger.warning("Gemini ListModels failed: status=%s response=%s", res.status_code, res.text[:300])
            return []
        raw_models = res.json().get("models", [])
    except Exception:
        logger.exception("Gemini ListModels error")
        return []

    excluded_tokens = ("embedding", "imagen", "veo", "tts", "audio", "aqa", "robotics", "computer-use")
    candidates: List[str] = []
    for m in raw_models:
        methods = m.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        name = (m.get("name") or "").removeprefix("models/").strip()
        lower = name.lower()
        if "gemini" not in lower or any(tok in lower for tok in excluded_tokens):
            continue
        candidates.append(name)

    def _priority(name: str) -> Tuple[int, str]:
        lower = name.lower()
        if "flash-lite" in lower:
            return (0, name)
        if "flash" in lower:
            return (1, name)
        return (2, name)

    candidates.sort(key=_priority)
    if candidates:
        logger.info("Discovered Gemini models for API key: %s", candidates[:8])
    return candidates


def _call_gemini(
    api_key: str,
    model_name: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    user_message: str,
) -> str | None:
    global _DISCOVERED_MODELS_CACHE

    contents = []
    for item in history[-6:]:
        role = "model" if item.get("role") == "assistant" else "user"
        text = (item.get("content") or "").strip()
        if text:
            contents.append({"role": role, "parts": [{"text": text}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.6,
            "maxOutputTokens": 900,
        },
    }

    initial_candidates: List[str] = []
    for m in [model_name, *_DISCOVERED_MODELS_CACHE, "gemini-3.5-flash-lite", "gemini-3.8-flash"]:
        cleaned = (m or "").removeprefix("models/").strip()
        if cleaned and cleaned not in initial_candidates:
            initial_candidates.append(cleaned)

    def _try_models(client: httpx.Client, models: List[str]) -> Tuple[str | None, bool]:
        saw_not_found = False
        for model in models:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            try:
                res = client.post(url, headers={"x-goog-api-key": api_key}, json=payload)
                if res.status_code != 200:
                    if res.status_code == 404:
                        saw_not_found = True
                    logger.warning(
                        "Gemini request failed: model=%s status=%s response=%s",
                        model,
                        res.status_code,
                        res.text[:500],
                    )
                    continue
                data = res.json()
                parts = (
                    data.get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [])
                )
                text = "".join(part.get("text", "") for part in parts).strip()
                if text:
                    return text, False
            except Exception:
                logger.exception("Gemini request error: model=%s", model)
                continue
        return None, saw_not_found

    with httpx.Client(timeout=12.0) as client:
        reply, saw_not_found = _try_models(client, initial_candidates)
        if reply:
            return reply

        if saw_not_found or not _DISCOVERED_MODELS_CACHE:
            discovered = _discover_gemini_models(client, api_key)
            _DISCOVERED_MODELS_CACHE = discovered
            remaining = [m for m in discovered if m not in initial_candidates][:4]
            if remaining:
                reply, _ = _try_models(client, remaining)
                if reply:
                    return reply

    return None


def _fallback_answer(snap: Dict[str, Any], message: str) -> str:
    q = message.lower().strip()
    profile: Profile | None = snap["profile"]
    contact: ContactInfo | None = snap["contact"]
    github, linkedin, location = _resolve_social_urls(profile, contact)
    name = profile.full_name if profile else "Muthupandi C"

    if any(k in q for k in ("hi", "hello", "hey", "vanakkam", "hai")) and len(q.split()) <= 4:
        return (
            f"Hi! I'm {name}'s Personal Portfolio Assistant. "
            "Ask me about his projects, technical skills, internships, education/CGPA, certificates, or contact details!"
        )

    if any(k in q for k in ("how are you", "howw are you", "how r u", "how are u")):
        return f"I'm doing well! I'm {name}'s portfolio assistant. What would you like to know about him?"

    if any(k in q for k in ("who are you", "what are you", "your name")):
        return f"I'm {name}'s Personal Portfolio Assistant. I can answer questions about his projects, skills, education, and contact details."

    if any(k in q for k in ("thanks", "thank you", "thank u")):
        return f"You're welcome! Feel free to ask me anything about {name}'s portfolio."

    if any(k in q for k in ("project", "build", "built", "work", "hospital", "digital twin", "career")):
        projs: List[Project] = snap["projects"]
        if not projs:
            return f"{name}'s projects will appear here once published."
        top = projs[:5]
        bullets = "\n".join(
            f"• {p.title} ({', '.join(p.technologies[:4])}) — {p.short_description}"
            for p in top
        )
        return f"Here are {name}'s featured engineering projects:\n{bullets}\n\nCheck the Projects page for full architecture and links!"

    if any(k in q for k in ("skill", "tech", "stack", "python", "java", "react", "fastapi", "flask", "sql")):
        skills: List[Skill] = snap["skills"]
        if not skills:
            return f"No published skills found for {name} yet."
        grouped: Dict[str, List[str]] = {}
        for s in skills:
            grouped.setdefault(s.category, []).append(s.name)
        summary = "\n".join(f"• {cat}: {', '.join(names)}" for cat, names in grouped.items())
        return f"{name}'s technical skill set:\n{summary}"

    if any(k in q for k in ("intern", "experience", "company", "robokwik", "edunet", "ei systems")):
        exps: List[Experience] = snap["experiences"]
        if not exps:
            return f"{name} is currently focused on academic projects and coursework."
        lines = "\n".join(
            f"• {e.role_title} at {e.organization} ({e.start_date} – {e.end_date}) — {e.description}"
            for e in exps
        )
        return f"Here is {name}'s internship & practical experience:\n{lines}"

    if any(k in q for k in ("educat", "college", "cgpa", "degree", "study", "student", "school", "hsc")):
        edus: List[Education] = snap["educations"]
        if edus:
            lines = "\n".join(
                f"• {ed.degree} — {ed.institution} ({ed.start_date} – {ed.end_date})"
                + (f" | {ed.score_label}: {ed.score_value}" if ed.score_value else "")
                for ed in edus
            )
            return f"Academic background:\n{lines}"
        if profile:
            return f"{name} is pursuing {profile.degree} at {profile.college} ({profile.education_duration}) with a CGPA of {profile.cgpa}."

    if any(k in q for k in ("certif", "oracle", "ibm", "guvi", "udemy", "course")):
        certs: List[Certificate] = snap["certificates"]
        if not certs:
            return "Certificates are updated regularly on the Certificates page."
        lines = "\n".join(f"• {c.title} ({c.issuer})" for c in certs[:6])
        return f"Verified certifications:\n{lines}"

    if any(k in q for k in ("achiev", "award", "prize", "nit", "vortex", "hack")):
        achs: List[Achievement] = snap["achievements"]
        if not achs:
            return "Achievements can be viewed on the Achievements page."
        lines = "\n".join(
            f"• {a.title}" + (f" ({a.prize_or_rank})" if a.prize_or_rank else "") + f" — {a.description}"
            for a in achs
        )
        return f"Highlights & recognitions:\n{lines}"

    if any(k in q for k in ("contact", "email", "mail", "phone", "hire", "github", "linkedin", "resume", "cv", "download")):
        parts = []
        if contact:
            parts.append(f"• Email: {contact.email}")
            parts.append(f"• Phone: {contact.phone}")
        if location:
            parts.append(f"• Location: {location}")
        if github:
            parts.append(f"• GitHub: {github}")
        if linkedin:
            parts.append(f"• LinkedIn: {linkedin}")
        if snap["has_resume"]:
            parts.append("• Resume: Click 'Download Resume' on the Home page.")
        return "You can connect with " + name + " here:\n" + "\n".join(parts)

    intro = profile.short_intro if profile else "B.Tech IT student building full-stack, AI, and cybersecurity applications."
    return (
        f"{name} is a {profile.degree if profile else 'B.Tech IT'} student"
        + (f" at {profile.college} (CGPA {profile.cgpa}). " if profile else ". ")
        + f"{intro}\n\nYou can ask me specifically about his projects, skills, internships, certificates, or contact details!"
    )


def generate_chat_reply(
    db: Session,
    message: str,
    history: List[Dict[str, str]],
) -> Tuple[str, Literal["gemini", "assistant"], List[str]]:
    snap = _load_portfolio_snapshot(db)
    env = _ChatbotEnv()
    api_key = env.GEMINI_API_KEY.strip()

    if api_key:
        system_context = _build_system_context(snap)
        gemini_reply = _call_gemini(
            api_key=api_key,
            model_name=env.GEMINI_MODEL.strip() or "gemini-3.5-flash-lite",
            system_prompt=system_context,
            history=history,
            user_message=message,
        )
        if gemini_reply:
            return gemini_reply, "gemini", DEFAULT_SUGGESTIONS[:3]
    else:
        logger.warning("GEMINI_API_KEY is not configured; using portfolio fallback assistant.")

    fallback_reply = _fallback_answer(snap, message)
    return fallback_reply, "assistant", DEFAULT_SUGGESTIONS[:3]

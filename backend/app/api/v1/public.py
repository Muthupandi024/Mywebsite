from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.api.deps import get_optional_admin
from app.core.config import get_settings
from app.core.database import get_db
from app.core.rate_limit import contact_rate_limiter, get_client_ip
from app.models.portfolio import (
    Achievement,
    AdminUser,
    Certificate,
    ContactInfo,
    ContactMessage,
    Education,
    Experience,
    Profile,
    Project,
    ResumeFile,
    Skill,
    WebsiteSetting,
)
from app.schemas.portfolio import (
    AchievementOut,
    CertificateOut,
    ContactInfoOut,
    ContactMessageCreate,
    EducationOut,
    ExperienceOut,
    PortfolioStatsOut,
    ProfileOut,
    ProjectOut,
    PublicPortfolioBundle,
    SkillOut,
    WebsiteSettingPublicOut,
)
from app.services.email_service import send_contact_notification

router = APIRouter(prefix="/public", tags=["Public Portfolio"])


def _include_drafts(preview: bool, admin: Optional[AdminUser]) -> bool:
    return bool(preview and admin is not None)


def _compute_stats(db: Session, include_drafts: bool = False) -> PortfolioStatsOut:
    proj_q = db.query(Project)
    skill_q = db.query(Skill)
    exp_q = db.query(Experience)
    ach_q = db.query(Achievement)
    cert_q = db.query(Certificate)

    if not include_drafts:
        proj_q = proj_q.filter(Project.is_published.is_(True))
        skill_q = skill_q.filter(Skill.is_published.is_(True))
        exp_q = exp_q.filter(Experience.is_published.is_(True))
        ach_q = ach_q.filter(Achievement.is_published.is_(True))
        cert_q = cert_q.filter(Certificate.is_published.is_(True))

    technical_skills_count = skill_q.filter(Skill.category != "Soft Skills").count()
    return PortfolioStatsOut(
        projects_count=proj_q.count(),
        technical_skills_count=technical_skills_count,
        internships_count=exp_q.count(),
        achievements_count=ach_q.count(),
        certificates_count=cert_q.count(),
    )


@router.get("/bundle", response_model=PublicPortfolioBundle)
def get_public_bundle(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> PublicPortfolioBundle:
    include_drafts = _include_drafts(preview, admin)
    profile = db.query(Profile).first()
    contact_info = db.query(ContactInfo).first()
    settings_row = db.query(WebsiteSetting).first()
    active_resume = (
        db.query(ResumeFile)
        .filter(ResumeFile.is_active.is_(True))
        .order_by(desc(ResumeFile.uploaded_at))
        .first()
    )

    if not settings_row:
        settings_out = WebsiteSettingPublicOut(
            site_title="Muthupandi C | Software Developer Portfolio",
            seo_title="Muthupandi C – Software Developer Portfolio",
            seo_description="Dynamic portfolio of Muthupandi C.",
            seo_keywords="Muthupandi C, Software Developer",
            theme_mode="dark",
            accent_color="electric",
            show_particles=True,
            show_custom_cursor=True,
        )
    else:
        settings_out = WebsiteSettingPublicOut.model_validate(settings_row)

    return PublicPortfolioBundle(
        profile=ProfileOut.model_validate(profile) if profile else None,
        stats=_compute_stats(db, include_drafts=include_drafts),
        contact_info=ContactInfoOut.model_validate(contact_info) if contact_info else None,
        settings=settings_out,
        has_active_resume=active_resume is not None,
        active_resume_title=active_resume.title if active_resume else None,
    )


@router.get("/profile", response_model=Optional[ProfileOut])
def get_profile(db: Session = Depends(get_db)) -> Optional[ProfileOut]:
    profile = db.query(Profile).first()
    return ProfileOut.model_validate(profile) if profile else None


@router.get("/stats", response_model=PortfolioStatsOut)
def get_stats(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> PortfolioStatsOut:
    return _compute_stats(db, include_drafts=_include_drafts(preview, admin))


@router.get("/skills", response_model=List[SkillOut])
def list_skills(
    category: Optional[str] = Query(default=None),
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[SkillOut]:
    q = db.query(Skill)
    if not _include_drafts(preview, admin):
        q = q.filter(Skill.is_published.is_(True))
    if category:
        q = q.filter(Skill.category == category)
    rows = q.order_by(asc(Skill.display_order), asc(Skill.id)).all()
    return [SkillOut.model_validate(r) for r in rows]


@router.get("/projects", response_model=List[ProjectOut])
def list_projects(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[ProjectOut]:
    q = db.query(Project)
    if not _include_drafts(preview, admin):
        q = q.filter(Project.is_published.is_(True))
    if category and category != "All":
        q = q.filter(Project.category == category)
    if featured is not None:
        q = q.filter(Project.is_featured.is_(featured))

    rows = q.order_by(asc(Project.display_order), desc(Project.id)).all()
    if search:
        needle = search.strip().lower()
        rows = [
            p
            for p in rows
            if needle in p.title.lower()
            or needle in p.short_description.lower()
            or needle in p.category.lower()
            or any(needle in tech.lower() for tech in (p.technologies or []))
        ]
    return [ProjectOut.model_validate(r) for r in rows]


@router.get("/projects/{slug}", response_model=ProjectOut)
def get_project_by_slug(
    slug: str,
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> ProjectOut:
    q = db.query(Project).filter(Project.slug == slug)
    if not _include_drafts(preview, admin):
        q = q.filter(Project.is_published.is_(True))
    project = q.first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    return ProjectOut.model_validate(project)


@router.get("/experiences", response_model=List[ExperienceOut])
def list_experiences(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[ExperienceOut]:
    q = db.query(Experience)
    if not _include_drafts(preview, admin):
        q = q.filter(Experience.is_published.is_(True))
    rows = q.order_by(asc(Experience.display_order), desc(Experience.id)).all()
    return [ExperienceOut.model_validate(r) for r in rows]


@router.get("/educations", response_model=List[EducationOut])
def list_educations(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[EducationOut]:
    q = db.query(Education)
    if not _include_drafts(preview, admin):
        q = q.filter(Education.is_published.is_(True))
    rows = q.order_by(asc(Education.display_order), desc(Education.id)).all()
    return [EducationOut.model_validate(r) for r in rows]


@router.get("/certificates", response_model=List[CertificateOut])
def list_certificates(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[CertificateOut]:
    q = db.query(Certificate)
    if not _include_drafts(preview, admin):
        q = q.filter(Certificate.is_published.is_(True))
    rows = q.order_by(asc(Certificate.display_order), desc(Certificate.id)).all()
    return [CertificateOut.model_validate(r) for r in rows]


@router.get("/achievements", response_model=List[AchievementOut])
def list_achievements(
    preview: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
) -> List[AchievementOut]:
    q = db.query(Achievement)
    if not _include_drafts(preview, admin):
        q = q.filter(Achievement.is_published.is_(True))
    rows = q.order_by(asc(Achievement.display_order), desc(Achievement.id)).all()
    return [AchievementOut.model_validate(r) for r in rows]


@router.get("/contact-info", response_model=Optional[ContactInfoOut])
def get_contact_info(db: Session = Depends(get_db)) -> Optional[ContactInfoOut]:
    info = db.query(ContactInfo).first()
    return ContactInfoOut.model_validate(info) if info else None


@router.get("/resume/download")
def download_active_resume(db: Session = Depends(get_db)):
    resume = (
        db.query(ResumeFile)
        .filter(ResumeFile.is_active.is_(True))
        .order_by(desc(ResumeFile.uploaded_at))
        .first()
    )
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active resume has been uploaded yet.",
        )

    settings = get_settings()
    rel = resume.file_url.removeprefix("/uploads/")
    file_path = (settings.upload_path / rel).resolve()
    if settings.upload_path.resolve() not in file_path.parents or not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume file missing from storage.",
        )

    safe_download_name = Path(resume.original_filename).name or "Muthupandi_C_Resume.pdf"
    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        filename=safe_download_name,
    )


@router.post("/contact", status_code=status.HTTP_201_CREATED)
def submit_contact_message(
    payload: ContactMessageCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    # 1. Honeypot & rapid-bot submission check
    if payload.website_honeypot and payload.website_honeypot.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Spam check failed.",
        )
    if payload.form_elapsed_ms is not None and payload.form_elapsed_ms < 800:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission too fast. Please try again.",
        )

    # 2. Rate limiting per IP
    client_ip = get_client_ip(request)
    contact_rate_limiter.check(f"contact:{client_ip}")

    # 3. Persist message securely
    msg = ContactMessage(
        name=payload.name.strip(),
        email=str(payload.email).strip().lower(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        ip_address=client_ip[:64],
        user_agent=(request.headers.get("user-agent") or "")[:500],
        is_read=False,
        is_archived=False,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    # 4. Optional SMTP email notification to owner
    contact_info = db.query(ContactInfo).first()
    website_settings = db.query(WebsiteSetting).first()
    if contact_info and website_settings:
        send_contact_notification(
            recipient_email=contact_info.email,
            sender_name=msg.name,
            sender_email=msg.email,
            subject=msg.subject,
            message_body=msg.message,
            website_settings=website_settings,
        )

    return {
        "message": "Thank you! Your message has been received.",
        "id": msg.id,
    }

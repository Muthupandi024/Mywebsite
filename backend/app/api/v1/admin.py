import re
from typing import List, Optional, Type

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import asc, desc
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.database import get_db
from app.core.storage import delete_upload_if_local, save_validated_upload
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
    AchievementCreate,
    AchievementOut,
    AchievementUpdate,
    AdminOverviewOut,
    CertificateCreate,
    CertificateOut,
    CertificateUpdate,
    ContactInfoOut,
    ContactInfoUpdate,
    ContactMessageOut,
    ContactMessagePatch,
    EducationCreate,
    EducationOut,
    EducationUpdate,
    ExperienceCreate,
    ExperienceOut,
    ExperienceUpdate,
    ProfileOut,
    ProfileUpdate,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    ReorderRequest,
    ResumeOut,
    SkillCreate,
    SkillOut,
    SkillUpdate,
    WebsiteSettingAdminOut,
    WebsiteSettingUpdate,
)

router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"],
    dependencies=[Depends(require_admin)],
)


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "project"


def _unique_project_slug(db: Session, base_slug: str, exclude_id: Optional[int] = None) -> str:
    candidate = _slugify(base_slug)
    suffix = 1
    while True:
        q = db.query(Project).filter(Project.slug == candidate)
        if exclude_id is not None:
            q = q.filter(Project.id != exclude_id)
        if not q.first():
            return candidate
        suffix += 1
        candidate = f"{_slugify(base_slug)}-{suffix}"


def _reorder_model(db: Session, model_cls: Type, req: ReorderRequest) -> dict:
    order_map = {item.id: item.display_order for item in req.items}
    if not order_map:
        return {"updated": 0}
    rows = db.query(model_cls).filter(model_cls.id.in_(order_map.keys())).all()
    for row in rows:
        row.display_order = order_map[row.id]
    db.commit()
    return {"updated": len(rows)}


# ---------- Overview ----------
@router.get("/overview", response_model=AdminOverviewOut)
def get_admin_overview(
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_admin),
) -> AdminOverviewOut:
    active_resume = (
        db.query(ResumeFile)
        .filter(ResumeFile.is_active.is_(True))
        .order_by(desc(ResumeFile.uploaded_at))
        .first()
    )
    recent_msgs = (
        db.query(ContactMessage)
        .filter(ContactMessage.is_archived.is_(False))
        .order_by(desc(ContactMessage.created_at))
        .limit(5)
        .all()
    )
    return AdminOverviewOut(
        projects_total=db.query(Project).count(),
        projects_published=db.query(Project).filter(Project.is_published.is_(True)).count(),
        skills_total=db.query(Skill).count(),
        experiences_total=db.query(Experience).count(),
        educations_total=db.query(Education).count(),
        certificates_total=db.query(Certificate).count(),
        achievements_total=db.query(Achievement).count(),
        unread_messages=db.query(ContactMessage)
        .filter(ContactMessage.is_read.is_(False), ContactMessage.is_archived.is_(False))
        .count(),
        total_messages=db.query(ContactMessage).count(),
        active_resume=ResumeOut.model_validate(active_resume) if active_resume else None,
        recent_messages=[ContactMessageOut.model_validate(m) for m in recent_msgs],
    )


# ---------- Upload ----------
@router.post("/upload")
async def upload_media(
    file: UploadFile = File(...),
    category: str = Form(...),
    allow_pdf: bool = Form(default=False),
) -> dict:
    url, original_name, size_bytes = await save_validated_upload(
        file=file,
        category=category,
        allow_pdf=allow_pdf,
        allow_image=True,
    )
    file_type = "pdf" if original_name.lower().endswith(".pdf") else "image"
    return {
        "url": url,
        "original_filename": original_name,
        "file_size_bytes": size_bytes,
        "file_type": file_type,
    }


# ---------- Profile ----------
@router.get("/profile", response_model=Optional[ProfileOut])
def admin_get_profile(db: Session = Depends(get_db)) -> Optional[ProfileOut]:
    p = db.query(Profile).first()
    return ProfileOut.model_validate(p) if p else None


@router.put("/profile", response_model=ProfileOut)
def admin_update_profile(payload: ProfileUpdate, db: Session = Depends(get_db)) -> ProfileOut:
    profile = db.query(Profile).first()
    data = payload.model_dump()
    if not profile:
        profile = Profile(**data)
        db.add(profile)
    else:
        for k, v in data.items():
            setattr(profile, k, v)

    contact = db.query(ContactInfo).first()
    if contact:
        contact.github_url = data.get("github_url")
        contact.linkedin_url = data.get("linkedin_url")
        if data.get("location"):
            contact.location = data["location"]

    db.commit()
    db.refresh(profile)
    return ProfileOut.model_validate(profile)


# ---------- Skills ----------
@router.get("/skills", response_model=List[SkillOut])
def admin_list_skills(db: Session = Depends(get_db)) -> List[SkillOut]:
    rows = db.query(Skill).order_by(asc(Skill.display_order), asc(Skill.id)).all()
    return [SkillOut.model_validate(r) for r in rows]


@router.post("/skills", response_model=SkillOut, status_code=status.HTTP_201_CREATED)
def admin_create_skill(payload: SkillCreate, db: Session = Depends(get_db)) -> SkillOut:
    data = payload.model_dump()
    if not data.get("show_proficiency"):
        data["proficiency"] = data.get("proficiency")
    row = Skill(**data)
    db.add(row)
    db.commit()
    db.refresh(row)
    return SkillOut.model_validate(row)


@router.put("/skills/{skill_id}", response_model=SkillOut)
def admin_update_skill(skill_id: int, payload: SkillUpdate, db: Session = Depends(get_db)) -> SkillOut:
    row = db.query(Skill).filter(Skill.id == skill_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    for k, v in payload.model_dump().items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return SkillOut.model_validate(row)


@router.delete("/skills/{skill_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_skill(skill_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Skill).filter(Skill.id == skill_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    db.delete(row)
    db.commit()


@router.patch("/skills/reorder")
def admin_reorder_skills(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Skill, payload)


# ---------- Projects ----------
@router.get("/projects", response_model=List[ProjectOut])
def admin_list_projects(db: Session = Depends(get_db)) -> List[ProjectOut]:
    rows = db.query(Project).order_by(asc(Project.display_order), desc(Project.id)).all()
    return [ProjectOut.model_validate(r) for r in rows]


@router.post("/projects", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def admin_create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> ProjectOut:
    data = payload.model_dump()
    raw_slug = data.get("slug") or data["title"]
    data["slug"] = _unique_project_slug(db, raw_slug)
    row = Project(**data)
    db.add(row)
    db.commit()
    db.refresh(row)
    return ProjectOut.model_validate(row)


@router.put("/projects/{project_id}", response_model=ProjectOut)
def admin_update_project(project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db)) -> ProjectOut:
    row = db.query(Project).filter(Project.id == project_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    data = payload.model_dump()
    raw_slug = data.get("slug") or data["title"]
    data["slug"] = _unique_project_slug(db, raw_slug, exclude_id=project_id)
    for k, v in data.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return ProjectOut.model_validate(row)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_project(project_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Project).filter(Project.id == project_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found.")
    delete_upload_if_local(row.thumbnail_url)
    for img in row.gallery_images or []:
        delete_upload_if_local(img)
    db.delete(row)
    db.commit()


@router.patch("/projects/reorder")
def admin_reorder_projects(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Project, payload)


# ---------- Experiences ----------
@router.get("/experiences", response_model=List[ExperienceOut])
def admin_list_experiences(db: Session = Depends(get_db)) -> List[ExperienceOut]:
    rows = db.query(Experience).order_by(asc(Experience.display_order), desc(Experience.id)).all()
    return [ExperienceOut.model_validate(r) for r in rows]


@router.post("/experiences", response_model=ExperienceOut, status_code=status.HTTP_201_CREATED)
def admin_create_experience(payload: ExperienceCreate, db: Session = Depends(get_db)) -> ExperienceOut:
    row = Experience(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return ExperienceOut.model_validate(row)


@router.put("/experiences/{exp_id}", response_model=ExperienceOut)
def admin_update_experience(
    exp_id: int, payload: ExperienceUpdate, db: Session = Depends(get_db)
) -> ExperienceOut:
    row = db.query(Experience).filter(Experience.id == exp_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience entry not found.")
    for k, v in payload.model_dump().items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return ExperienceOut.model_validate(row)


@router.delete("/experiences/{exp_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_experience(exp_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Experience).filter(Experience.id == exp_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience entry not found.")
    db.delete(row)
    db.commit()


@router.patch("/experiences/reorder")
def admin_reorder_experiences(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Experience, payload)


# ---------- Education ----------
@router.get("/educations", response_model=List[EducationOut])
def admin_list_educations(db: Session = Depends(get_db)) -> List[EducationOut]:
    rows = db.query(Education).order_by(asc(Education.display_order), desc(Education.id)).all()
    return [EducationOut.model_validate(r) for r in rows]


@router.post("/educations", response_model=EducationOut, status_code=status.HTTP_201_CREATED)
def admin_create_education(payload: EducationCreate, db: Session = Depends(get_db)) -> EducationOut:
    row = Education(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return EducationOut.model_validate(row)


@router.put("/educations/{edu_id}", response_model=EducationOut)
def admin_update_education(
    edu_id: int, payload: EducationUpdate, db: Session = Depends(get_db)
) -> EducationOut:
    row = db.query(Education).filter(Education.id == edu_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Education entry not found.")
    for k, v in payload.model_dump().items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return EducationOut.model_validate(row)


@router.delete("/educations/{edu_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_education(edu_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Education).filter(Education.id == edu_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Education entry not found.")
    db.delete(row)
    db.commit()


@router.patch("/educations/reorder")
def admin_reorder_educations(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Education, payload)


# ---------- Certificates ----------
@router.get("/certificates", response_model=List[CertificateOut])
def admin_list_certificates(db: Session = Depends(get_db)) -> List[CertificateOut]:
    rows = db.query(Certificate).order_by(asc(Certificate.display_order), desc(Certificate.id)).all()
    return [CertificateOut.model_validate(r) for r in rows]


@router.post("/certificates", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
def admin_create_certificate(
    payload: CertificateCreate, db: Session = Depends(get_db)
) -> CertificateOut:
    row = Certificate(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return CertificateOut.model_validate(row)


@router.put("/certificates/{cert_id}", response_model=CertificateOut)
def admin_update_certificate(
    cert_id: int, payload: CertificateUpdate, db: Session = Depends(get_db)
) -> CertificateOut:
    row = db.query(Certificate).filter(Certificate.id == cert_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found.")
    for k, v in payload.model_dump().items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return CertificateOut.model_validate(row)


@router.delete("/certificates/{cert_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_certificate(cert_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Certificate).filter(Certificate.id == cert_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found.")
    delete_upload_if_local(row.file_url)
    db.delete(row)
    db.commit()


@router.patch("/certificates/reorder")
def admin_reorder_certificates(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Certificate, payload)


# ---------- Achievements ----------
@router.get("/achievements", response_model=List[AchievementOut])
def admin_list_achievements(db: Session = Depends(get_db)) -> List[AchievementOut]:
    rows = db.query(Achievement).order_by(asc(Achievement.display_order), desc(Achievement.id)).all()
    return [AchievementOut.model_validate(r) for r in rows]


@router.post("/achievements", response_model=AchievementOut, status_code=status.HTTP_201_CREATED)
def admin_create_achievement(
    payload: AchievementCreate, db: Session = Depends(get_db)
) -> AchievementOut:
    row = Achievement(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return AchievementOut.model_validate(row)


@router.put("/achievements/{ach_id}", response_model=AchievementOut)
def admin_update_achievement(
    ach_id: int, payload: AchievementUpdate, db: Session = Depends(get_db)
) -> AchievementOut:
    row = db.query(Achievement).filter(Achievement.id == ach_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Achievement not found.")
    for k, v in payload.model_dump().items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return AchievementOut.model_validate(row)


@router.delete("/achievements/{ach_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_achievement(ach_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(Achievement).filter(Achievement.id == ach_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Achievement not found.")
    delete_upload_if_local(row.image_url)
    db.delete(row)
    db.commit()


@router.patch("/achievements/reorder")
def admin_reorder_achievements(payload: ReorderRequest, db: Session = Depends(get_db)) -> dict:
    return _reorder_model(db, Achievement, payload)


# ---------- Resume Management ----------
@router.get("/resumes", response_model=List[ResumeOut])
def admin_list_resumes(db: Session = Depends(get_db)) -> List[ResumeOut]:
    rows = db.query(ResumeFile).order_by(desc(ResumeFile.uploaded_at)).all()
    return [ResumeOut.model_validate(r) for r in rows]


@router.post("/resumes", response_model=ResumeOut, status_code=status.HTTP_201_CREATED)
async def admin_upload_resume(
    title: str = Form(...),
    set_active: bool = Form(default=True),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> ResumeOut:
    url, original_name, size_bytes = await save_validated_upload(
        file=file,
        category="resumes",
        allow_pdf=True,
        allow_image=False,
    )
    if set_active:
        db.query(ResumeFile).update({ResumeFile.is_active: False})

    row = ResumeFile(
        title=title.strip() or "Muthupandi C Resume",
        file_url=url,
        original_filename=original_name,
        file_size_bytes=size_bytes,
        is_active=set_active,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ResumeOut.model_validate(row)


@router.patch("/resumes/{resume_id}/activate", response_model=ResumeOut)
def admin_activate_resume(resume_id: int, db: Session = Depends(get_db)) -> ResumeOut:
    row = db.query(ResumeFile).filter(ResumeFile.id == resume_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    db.query(ResumeFile).update({ResumeFile.is_active: False})
    row.is_active = True
    db.commit()
    db.refresh(row)
    return ResumeOut.model_validate(row)


@router.delete("/resumes/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_resume(resume_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(ResumeFile).filter(ResumeFile.id == resume_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    delete_upload_if_local(row.file_url)
    db.delete(row)
    db.commit()


# ---------- Contact Info ----------
@router.get("/contact-info", response_model=Optional[ContactInfoOut])
def admin_get_contact_info(db: Session = Depends(get_db)) -> Optional[ContactInfoOut]:
    info = db.query(ContactInfo).first()
    return ContactInfoOut.model_validate(info) if info else None


@router.put("/contact-info", response_model=ContactInfoOut)
def admin_update_contact_info(
    payload: ContactInfoUpdate, db: Session = Depends(get_db)
) -> ContactInfoOut:
    info = db.query(ContactInfo).first()
    data = payload.model_dump()
    if not info:
        info = ContactInfo(**data)
        db.add(info)
    else:
        for k, v in data.items():
            setattr(info, k, v)

    profile = db.query(Profile).first()
    if profile:
        profile.github_url = data.get("github_url")
        profile.linkedin_url = data.get("linkedin_url")
        if data.get("location"):
            profile.location = data["location"]

    db.commit()
    db.refresh(info)
    return ContactInfoOut.model_validate(info)


# ---------- Contact Messages ----------
@router.get("/messages", response_model=List[ContactMessageOut])
def admin_list_messages(
    filter_by: str = Query(default="all", pattern="^(all|unread|archived)$"),
    db: Session = Depends(get_db),
) -> List[ContactMessageOut]:
    q = db.query(ContactMessage)
    if filter_by == "unread":
        q = q.filter(ContactMessage.is_read.is_(False), ContactMessage.is_archived.is_(False))
    elif filter_by == "archived":
        q = q.filter(ContactMessage.is_archived.is_(True))
    else:
        q = q.filter(ContactMessage.is_archived.is_(False))
    rows = q.order_by(desc(ContactMessage.created_at)).all()
    return [ContactMessageOut.model_validate(r) for r in rows]


@router.patch("/messages/{message_id}", response_model=ContactMessageOut)
def admin_patch_message(
    message_id: int,
    payload: ContactMessagePatch,
    db: Session = Depends(get_db),
) -> ContactMessageOut:
    row = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    if payload.is_read is not None:
        row.is_read = payload.is_read
    if payload.is_archived is not None:
        row.is_archived = payload.is_archived
    db.commit()
    db.refresh(row)
    return ContactMessageOut.model_validate(row)


@router.delete("/messages/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_message(message_id: int, db: Session = Depends(get_db)) -> None:
    row = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    db.delete(row)
    db.commit()


# ---------- Website Settings (Theme & SEO) ----------
@router.get("/settings", response_model=Optional[WebsiteSettingAdminOut])
def admin_get_settings(db: Session = Depends(get_db)) -> Optional[WebsiteSettingAdminOut]:
    row = db.query(WebsiteSetting).first()
    return WebsiteSettingAdminOut.model_validate(row) if row else None


@router.put("/settings", response_model=WebsiteSettingAdminOut)
def admin_update_settings(
    payload: WebsiteSettingUpdate, db: Session = Depends(get_db)
) -> WebsiteSettingAdminOut:
    row = db.query(WebsiteSetting).first()
    data = payload.model_dump()
    if not row:
        row = WebsiteSetting(**data)
        db.add(row)
    else:
        for k, v in data.items():
            setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return WebsiteSettingAdminOut.model_validate(row)

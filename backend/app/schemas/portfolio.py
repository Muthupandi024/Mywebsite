from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


def _clean_optional_url(v: Optional[str]) -> Optional[str]:
    if v is None:
        return None
    v = v.strip()
    if not v:
        return None
    if v.startswith("/") or v.startswith("http://") or v.startswith("https://"):
        return v
    raise ValueError("URL must start with '/', 'http://', or 'https://'")


# ---------- Auth ----------
class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=4, max_length=255)


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    username: str
    role: str
    is_active: bool
    last_login_at: Optional[datetime] = None


class AuthStatusResponse(BaseModel):
    authenticated: bool
    user: Optional[AdminUserOut] = None


def _validate_strong_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if not any(c.isupper() for c in value):
        raise ValueError("Password must include at least one uppercase letter.")
    if not any(c.islower() for c in value):
        raise ValueError("Password must include at least one lowercase letter.")
    if not any(c.isdigit() for c in value):
        raise ValueError("Password must include at least one number.")
    if not any(not c.isalnum() for c in value):
        raise ValueError("Password must include at least one special character.")
    return value


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=255)
    new_password: str = Field(..., min_length=8, max_length=255)
    confirm_password: str = Field(..., min_length=8, max_length=255)

    @field_validator("new_password")
    @classmethod
    def check_strength(cls, v: str) -> str:
        return _validate_strong_password(v)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")
    new_password: str = Field(..., min_length=8, max_length=255)
    confirm_password: str = Field(..., min_length=8, max_length=255)

    @field_validator("new_password")
    @classmethod
    def check_strength(cls, v: str) -> str:
        return _validate_strong_password(v)


# ---------- Profile ----------
class ProfileBase(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    professional_title: str = Field(..., min_length=2, max_length=255)
    animated_roles: List[str] = Field(default_factory=list)
    short_intro: str = Field(..., min_length=10, max_length=1500)
    summary: str = Field(..., min_length=10, max_length=5000)
    location: str = Field(..., min_length=2, max_length=150)
    career_interests: List[str] = Field(default_factory=list)
    profile_image_url: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    degree: str = Field(..., min_length=2, max_length=200)
    college: str = Field(..., min_length=2, max_length=255)
    education_duration: str = Field(..., min_length=2, max_length=100)
    cgpa: str = Field(..., min_length=1, max_length=32)
    open_to_work: bool = True

    @field_validator("profile_image_url", "github_url", "linkedin_url")
    @classmethod
    def validate_urls(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class ProfileUpdate(ProfileBase):
    pass


class ProfileOut(ProfileBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    updated_at: datetime


# ---------- Skills ----------
SKILL_CATEGORIES = (
    "Programming Languages",
    "Frameworks and Libraries",
    "Core Concepts",
    "Tools and Platforms",
    "Soft Skills",
)


class SkillBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=2, max_length=100)
    icon_name: Optional[str] = Field(default="Code2", max_length=80)
    proficiency: Optional[int] = Field(default=None, ge=0, le=100)
    show_proficiency: bool = False
    display_order: int = 0
    is_published: bool = True


class SkillCreate(SkillBase):
    pass


class SkillUpdate(SkillBase):
    pass


class SkillOut(SkillBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


# ---------- Projects ----------
class ProjectBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=220)
    short_description: str = Field(..., min_length=10, max_length=1000)
    full_description: str = Field(..., min_length=10, max_length=15000)
    technologies: List[str] = Field(default_factory=list)
    category: str = Field(..., min_length=2, max_length=100)
    thumbnail_url: Optional[str] = None
    gallery_images: List[str] = Field(default_factory=list)
    github_url: Optional[str] = None
    live_demo_url: Optional[str] = None
    is_featured: bool = False
    is_published: bool = True
    display_order: int = 0

    @field_validator("thumbnail_url", "github_url", "live_demo_url")
    @classmethod
    def validate_urls(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(ProjectBase):
    pass


class ProjectOut(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    created_at: datetime
    updated_at: datetime


# ---------- Experience ----------
class ExperienceBase(BaseModel):
    role_title: str = Field(..., min_length=2, max_length=200)
    organization: str = Field(..., min_length=2, max_length=255)
    location: Optional[str] = Field(default=None, max_length=150)
    start_date: str = Field(..., min_length=2, max_length=80)
    end_date: str = Field(..., min_length=2, max_length=80)
    is_current: bool = False
    description: str = Field(..., min_length=10, max_length=5000)
    skills_learned: List[str] = Field(default_factory=list)
    technologies: List[str] = Field(default_factory=list)
    display_order: int = 0
    is_published: bool = True


class ExperienceCreate(ExperienceBase):
    pass


class ExperienceUpdate(ExperienceBase):
    pass


class ExperienceOut(ExperienceBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


# ---------- Education ----------
class EducationBase(BaseModel):
    degree: str = Field(..., min_length=2, max_length=200)
    field_of_study: Optional[str] = Field(default=None, max_length=200)
    institution: str = Field(..., min_length=2, max_length=255)
    location: Optional[str] = Field(default=None, max_length=150)
    start_date: str = Field(..., min_length=2, max_length=80)
    end_date: str = Field(..., min_length=2, max_length=80)
    score_label: Optional[str] = Field(default=None, max_length=50)
    score_value: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = Field(default=None, max_length=3000)
    display_order: int = 0
    is_published: bool = True


class EducationCreate(EducationBase):
    pass


class EducationUpdate(EducationBase):
    pass


class EducationOut(EducationBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


# ---------- Certificates ----------
class CertificateBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    issuer: str = Field(..., min_length=2, max_length=200)
    issue_date: Optional[str] = Field(default=None, max_length=80)
    credential_id: Optional[str] = Field(default=None, max_length=150)
    credential_url: Optional[str] = None
    file_url: Optional[str] = None
    file_type: Optional[Literal["image", "pdf"]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    display_order: int = 0
    is_published: bool = True

    @field_validator("credential_url", "file_url")
    @classmethod
    def validate_urls(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class CertificateCreate(CertificateBase):
    pass


class CertificateUpdate(CertificateBase):
    pass


class CertificateOut(CertificateBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


# ---------- Achievements ----------
class AchievementBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    event_name: Optional[str] = Field(default=None, max_length=200)
    organizer: Optional[str] = Field(default=None, max_length=200)
    date_str: Optional[str] = Field(default=None, max_length=80)
    prize_or_rank: Optional[str] = Field(default=None, max_length=150)
    description: str = Field(..., min_length=5, max_length=3000)
    image_url: Optional[str] = None
    display_order: int = 0
    is_published: bool = True

    @field_validator("image_url")
    @classmethod
    def validate_url(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class AchievementCreate(AchievementBase):
    pass


class AchievementUpdate(AchievementBase):
    pass


class AchievementOut(AchievementBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime
    updated_at: datetime


# ---------- Resume ----------
class ResumeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    file_url: str
    original_filename: str
    file_size_bytes: int
    is_active: bool
    uploaded_at: datetime


# ---------- Contact Info & Messages ----------
class ContactInfoBase(BaseModel):
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=50)
    location: str = Field(..., min_length=2, max_length=150)
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    availability_text: Optional[str] = Field(default=None, max_length=255)

    @field_validator("linkedin_url", "github_url")
    @classmethod
    def validate_urls(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class ContactInfoUpdate(ContactInfoBase):
    pass


class ContactInfoOut(ContactInfoBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    updated_at: datetime


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=4000)
    # Anti-spam fields
    website_honeypot: Optional[str] = Field(default="", max_length=200)
    form_elapsed_ms: Optional[int] = Field(default=None)


class ContactMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: EmailStr
    subject: str
    message: str
    ip_address: Optional[str] = None
    is_read: bool
    is_archived: bool
    created_at: datetime


class ContactMessagePatch(BaseModel):
    is_read: Optional[bool] = None
    is_archived: Optional[bool] = None


# ---------- Website Settings ----------
class WebsiteSettingBase(BaseModel):
    site_title: str = Field(..., min_length=2, max_length=200)
    seo_title: str = Field(..., min_length=2, max_length=200)
    seo_description: str = Field(..., min_length=10, max_length=1000)
    seo_keywords: str = Field(..., min_length=2, max_length=1000)
    og_image_url: Optional[str] = None
    theme_mode: Literal["dark", "light", "system"] = "dark"
    accent_color: Literal["electric", "purple", "cyan"] = "electric"
    show_particles: bool = True
    show_custom_cursor: bool = True
    email_notifications_enabled: bool = False
    smtp_host: Optional[str] = Field(default=None, max_length=200)
    smtp_port: Optional[int] = Field(default=587, ge=1, le=65535)
    smtp_user: Optional[str] = Field(default=None, max_length=255)
    smtp_from: Optional[str] = Field(default=None, max_length=255)

    @field_validator("og_image_url")
    @classmethod
    def validate_url(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_url(v)


class WebsiteSettingUpdate(WebsiteSettingBase):
    pass


class WebsiteSettingPublicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    site_title: str
    seo_title: str
    seo_description: str
    seo_keywords: str
    og_image_url: Optional[str] = None
    theme_mode: str
    accent_color: str
    show_particles: bool
    show_custom_cursor: bool


class WebsiteSettingAdminOut(WebsiteSettingBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    updated_at: datetime


# ---------- Reorder & Stats ----------
class ReorderItem(BaseModel):
    id: int
    display_order: int


class ReorderRequest(BaseModel):
    items: List[ReorderItem]


class PortfolioStatsOut(BaseModel):
    projects_count: int
    technical_skills_count: int
    internships_count: int
    achievements_count: int
    certificates_count: int


class AdminOverviewOut(BaseModel):
    projects_total: int
    projects_published: int
    skills_total: int
    experiences_total: int
    educations_total: int
    certificates_total: int
    achievements_total: int
    unread_messages: int
    total_messages: int
    active_resume: Optional[ResumeOut] = None
    recent_messages: List[ContactMessageOut] = Field(default_factory=list)


class PublicPortfolioBundle(BaseModel):
    profile: Optional[ProfileOut] = None
    stats: PortfolioStatsOut
    contact_info: Optional[ContactInfoOut] = None
    settings: WebsiteSettingPublicOut
    has_active_resume: bool
    active_resume_title: Optional[str] = None

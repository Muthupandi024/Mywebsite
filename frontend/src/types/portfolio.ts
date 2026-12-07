export interface AdminUser {
  id: number;
  email: string;
  username: string;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
}

export interface AuthStatus {
  authenticated: boolean;
  user: AdminUser | null;
}

export interface Profile {
  id: number;
  full_name: string;
  professional_title: string;
  animated_roles: string[];
  short_intro: string;
  summary: string;
  location: string;
  career_interests: string[];
  profile_image_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  degree: string;
  college: string;
  education_duration: string;
  cgpa: string;
  open_to_work: boolean;
  updated_at: string;
}

export type ProfilePayload = Omit<Profile, "id" | "updated_at">;

export interface Skill {
  id: number;
  name: string;
  category: string;
  icon_name: string | null;
  proficiency: number | null;
  show_proficiency: boolean;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type SkillPayload = Omit<Skill, "id" | "created_at" | "updated_at">;

export interface Project {
  id: number;
  title: string;
  slug: string;
  short_description: string;
  full_description: string;
  technologies: string[];
  category: string;
  thumbnail_url: string | null;
  gallery_images: string[];
  github_url: string | null;
  live_demo_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type ProjectPayload = Omit<Project, "id" | "slug" | "created_at" | "updated_at"> & {
  slug?: string | null;
};

export interface Experience {
  id: number;
  role_title: string;
  organization: string;
  location: string | null;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  skills_learned: string[];
  technologies: string[];
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type ExperiencePayload = Omit<Experience, "id" | "created_at" | "updated_at">;

export interface Education {
  id: number;
  degree: string;
  field_of_study: string | null;
  institution: string;
  location: string | null;
  start_date: string;
  end_date: string;
  score_label: string | null;
  score_value: string | null;
  description: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type EducationPayload = Omit<Education, "id" | "created_at" | "updated_at">;

export interface Certificate {
  id: number;
  title: string;
  issuer: string;
  issue_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
  file_url: string | null;
  file_type: "image" | "pdf" | null;
  description: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type CertificatePayload = Omit<Certificate, "id" | "created_at" | "updated_at">;

export interface Achievement {
  id: number;
  title: string;
  event_name: string | null;
  organizer: string | null;
  date_str: string | null;
  prize_or_rank: string | null;
  description: string;
  image_url: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type AchievementPayload = Omit<Achievement, "id" | "created_at" | "updated_at">;

export interface ResumeFile {
  id: number;
  title: string;
  file_url: string;
  original_filename: string;
  file_size_bytes: number;
  is_active: boolean;
  uploaded_at: string;
}

export interface ContactInfo {
  id: number;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string | null;
  github_url: string | null;
  availability_text: string | null;
  updated_at: string;
}

export type ContactInfoPayload = Omit<ContactInfo, "id" | "updated_at">;

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  ip_address: string | null;
  is_read: boolean;
  is_archived: boolean;
  created_at: string;
}

export interface WebsiteSettingsPublic {
  site_title: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  og_image_url: string | null;
  theme_mode: "dark" | "light" | "system";
  accent_color: "electric" | "purple" | "cyan";
  show_particles: boolean;
  show_custom_cursor: boolean;
}

export interface WebsiteSettingsAdmin extends WebsiteSettingsPublic {
  id: number;
  email_notifications_enabled: boolean;
  smtp_host: string | null;
  smtp_port: number | null;
  smtp_user: string | null;
  smtp_from: string | null;
  updated_at: string;
}

export type WebsiteSettingsPayload = Omit<WebsiteSettingsAdmin, "id" | "updated_at">;

export interface PortfolioStats {
  projects_count: number;
  technical_skills_count: number;
  internships_count: number;
  achievements_count: number;
  certificates_count: number;
}

export interface PublicBundle {
  profile: Profile | null;
  stats: PortfolioStats;
  contact_info: ContactInfo | null;
  settings: WebsiteSettingsPublic;
  has_active_resume: boolean;
  active_resume_title: string | null;
}

export interface AdminOverview {
  projects_total: number;
  projects_published: number;
  skills_total: number;
  experiences_total: number;
  educations_total: number;
  certificates_total: number;
  achievements_total: number;
  unread_messages: number;
  total_messages: number;
  active_resume: ResumeFile | null;
  recent_messages: ContactMessage[];
}

export const SKILL_CATEGORIES = [
  "Programming Languages",
  "Frameworks and Libraries",
  "Core Concepts",
  "Tools and Platforms",
  "Soft Skills",
] as const;

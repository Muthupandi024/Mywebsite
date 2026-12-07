import { apiRequest } from "./client";
import type {
  Achievement,
  AchievementPayload,
  AdminOverview,
  AdminUser,
  AuthStatus,
  Certificate,
  CertificatePayload,
  ContactInfo,
  ContactInfoPayload,
  ContactMessage,
  Education,
  EducationPayload,
  Experience,
  ExperiencePayload,
  Profile,
  ProfilePayload,
  Project,
  ProjectPayload,
  ResumeFile,
  Skill,
  SkillPayload,
  WebsiteSettingsAdmin,
  WebsiteSettingsPayload,
} from "../types/portfolio";

export const adminApi = {
  // Auth
  login: (identifier: string, password: string) =>
    apiRequest<AuthStatus>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),
  logout: () =>
    apiRequest<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
    }),
  status: () => apiRequest<AuthStatus>("/api/v1/auth/status"),
  me: () => apiRequest<AdminUser>("/api/v1/auth/me"),
  changePassword: (payload: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }) =>
    apiRequest<{ message: string }>("/api/v1/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email: string) =>
    apiRequest<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload: {
    email: string;
    otp_code: string;
    new_password: string;
    confirm_password: string;
  }) =>
    apiRequest<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Overview
  getOverview: () => apiRequest<AdminOverview>("/api/v1/admin/overview"),

  // Upload
  uploadFile: async (file: File, category: string, allowPdf = false) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("category", category);
    fd.append("allow_pdf", String(allowPdf));
    return apiRequest<{
      url: string;
      original_filename: string;
      file_size_bytes: number;
      file_type: "image" | "pdf";
    }>("/api/v1/admin/upload", {
      method: "POST",
      body: fd,
    });
  },

  // Profile
  getProfile: () => apiRequest<Profile | null>("/api/v1/admin/profile"),
  updateProfile: (payload: ProfilePayload) =>
    apiRequest<Profile>("/api/v1/admin/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  // Skills
  listSkills: () => apiRequest<Skill[]>("/api/v1/admin/skills"),
  createSkill: (payload: SkillPayload) =>
    apiRequest<Skill>("/api/v1/admin/skills", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSkill: (id: number, payload: SkillPayload) =>
    apiRequest<Skill>(`/api/v1/admin/skills/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id: number) =>
    apiRequest<void>(`/api/v1/admin/skills/${id}`, { method: "DELETE" }),
  reorderSkills: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/skills/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Projects
  listProjects: () => apiRequest<Project[]>("/api/v1/admin/projects"),
  createProject: (payload: ProjectPayload) =>
    apiRequest<Project>("/api/v1/admin/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: ProjectPayload) =>
    apiRequest<Project>(`/api/v1/admin/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: number) =>
    apiRequest<void>(`/api/v1/admin/projects/${id}`, { method: "DELETE" }),
  reorderProjects: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/projects/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Experiences
  listExperiences: () => apiRequest<Experience[]>("/api/v1/admin/experiences"),
  createExperience: (payload: ExperiencePayload) =>
    apiRequest<Experience>("/api/v1/admin/experiences", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateExperience: (id: number, payload: ExperiencePayload) =>
    apiRequest<Experience>(`/api/v1/admin/experiences/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteExperience: (id: number) =>
    apiRequest<void>(`/api/v1/admin/experiences/${id}`, { method: "DELETE" }),
  reorderExperiences: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/experiences/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Education
  listEducations: () => apiRequest<Education[]>("/api/v1/admin/educations"),
  createEducation: (payload: EducationPayload) =>
    apiRequest<Education>("/api/v1/admin/educations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateEducation: (id: number, payload: EducationPayload) =>
    apiRequest<Education>(`/api/v1/admin/educations/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteEducation: (id: number) =>
    apiRequest<void>(`/api/v1/admin/educations/${id}`, { method: "DELETE" }),
  reorderEducations: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/educations/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Certificates
  listCertificates: () => apiRequest<Certificate[]>("/api/v1/admin/certificates"),
  createCertificate: (payload: CertificatePayload) =>
    apiRequest<Certificate>("/api/v1/admin/certificates", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCertificate: (id: number, payload: CertificatePayload) =>
    apiRequest<Certificate>(`/api/v1/admin/certificates/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteCertificate: (id: number) =>
    apiRequest<void>(`/api/v1/admin/certificates/${id}`, { method: "DELETE" }),
  reorderCertificates: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/certificates/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Achievements
  listAchievements: () => apiRequest<Achievement[]>("/api/v1/admin/achievements"),
  createAchievement: (payload: AchievementPayload) =>
    apiRequest<Achievement>("/api/v1/admin/achievements", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAchievement: (id: number, payload: AchievementPayload) =>
    apiRequest<Achievement>(`/api/v1/admin/achievements/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAchievement: (id: number) =>
    apiRequest<void>(`/api/v1/admin/achievements/${id}`, { method: "DELETE" }),
  reorderAchievements: (items: { id: number; display_order: number }[]) =>
    apiRequest<{ updated: number }>("/api/v1/admin/achievements/reorder", {
      method: "PATCH",
      body: JSON.stringify({ items }),
    }),

  // Resumes
  listResumes: () => apiRequest<ResumeFile[]>("/api/v1/admin/resumes"),
  uploadResume: (title: string, file: File, setActive = true) => {
    const fd = new FormData();
    fd.append("title", title);
    fd.append("set_active", String(setActive));
    fd.append("file", file);
    return apiRequest<ResumeFile>("/api/v1/admin/resumes", {
      method: "POST",
      body: fd,
    });
  },
  activateResume: (id: number) =>
    apiRequest<ResumeFile>(`/api/v1/admin/resumes/${id}/activate`, { method: "PATCH" }),
  deleteResume: (id: number) =>
    apiRequest<void>(`/api/v1/admin/resumes/${id}`, { method: "DELETE" }),

  // Contact info & messages
  getContactInfo: () => apiRequest<ContactInfo | null>("/api/v1/admin/contact-info"),
  updateContactInfo: (payload: ContactInfoPayload) =>
    apiRequest<ContactInfo>("/api/v1/admin/contact-info", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  listMessages: (filterBy: "all" | "unread" | "archived" = "all") =>
    apiRequest<ContactMessage[]>(`/api/v1/admin/messages?filter_by=${filterBy}`),
  patchMessage: (id: number, patch: { is_read?: boolean; is_archived?: boolean }) =>
    apiRequest<ContactMessage>(`/api/v1/admin/messages/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  deleteMessage: (id: number) =>
    apiRequest<void>(`/api/v1/admin/messages/${id}`, { method: "DELETE" }),

  // Settings
  getSettings: () => apiRequest<WebsiteSettingsAdmin | null>("/api/v1/admin/settings"),
  updateSettings: (payload: WebsiteSettingsPayload) =>
    apiRequest<WebsiteSettingsAdmin>("/api/v1/admin/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

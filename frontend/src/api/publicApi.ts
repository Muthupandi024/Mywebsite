import { apiRequest } from "./client";
import type {
  Achievement,
  Certificate,
  ContactInfo,
  Education,
  Experience,
  PortfolioStats,
  Profile,
  Project,
  PublicBundle,
  Skill,
} from "../types/portfolio";

const qPreview = (preview: boolean) => (preview ? "preview=true" : "");

export const publicApi = {
  getBundle: (preview = false) =>
    apiRequest<PublicBundle>(`/api/v1/public/bundle${preview ? "?preview=true" : ""}`),

  getProfile: () => apiRequest<Profile | null>("/api/v1/public/profile"),

  getStats: (preview = false) =>
    apiRequest<PortfolioStats>(`/api/v1/public/stats${preview ? "?preview=true" : ""}`),

  getSkills: (preview = false) =>
    apiRequest<Skill[]>(`/api/v1/public/skills${preview ? "?preview=true" : ""}`),

  getProjects: (params?: {
    search?: string;
    category?: string;
    featured?: boolean;
    preview?: boolean;
  }) => {
    const sp = new URLSearchParams();
    if (params?.search) sp.set("search", params.search);
    if (params?.category && params.category !== "All") sp.set("category", params.category);
    if (params?.featured !== undefined) sp.set("featured", String(params.featured));
    if (params?.preview) sp.set("preview", "true");
    const qs = sp.toString();
    return apiRequest<Project[]>(`/api/v1/public/projects${qs ? `?${qs}` : ""}`);
  },

  getProjectBySlug: (slug: string, preview = false) =>
    apiRequest<Project>(
      `/api/v1/public/projects/${encodeURIComponent(slug)}${preview ? `?${qPreview(true)}` : ""}`
    ),

  getExperiences: (preview = false) =>
    apiRequest<Experience[]>(`/api/v1/public/experiences${preview ? "?preview=true" : ""}`),

  getEducations: (preview = false) =>
    apiRequest<Education[]>(`/api/v1/public/educations${preview ? "?preview=true" : ""}`),

  getCertificates: (preview = false) =>
    apiRequest<Certificate[]>(`/api/v1/public/certificates${preview ? "?preview=true" : ""}`),

  getAchievements: (preview = false) =>
    apiRequest<Achievement[]>(`/api/v1/public/achievements${preview ? "?preview=true" : ""}`),

  getContactInfo: () => apiRequest<ContactInfo | null>("/api/v1/public/contact-info"),

  submitContact: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
    website_honeypot: string;
    form_elapsed_ms: number;
  }) =>
    apiRequest<{ message: string; id: number }>("/api/v1/public/contact", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

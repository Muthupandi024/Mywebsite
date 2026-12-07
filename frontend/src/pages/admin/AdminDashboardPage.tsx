import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Briefcase,
  Code2,
  Eye,
  FileText,
  FolderGit2,
  Globe,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Palette,
  Trophy,
  User,
  X,
} from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useAuth } from "../../context/AuthContext";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { AdminOverview } from "../../types/portfolio";
import { LoadingState } from "../../components/common/LoadingState";
import { AchievementsPanel } from "../../components/admin/AchievementsPanel";
import { AccountSecurityPanel } from "../../components/admin/AccountSecurityPanel";
import { CertificatesPanel } from "../../components/admin/CertificatesPanel";
import { ContactInfoPanel } from "../../components/admin/ContactInfoPanel";
import { EducationPanel } from "../../components/admin/EducationPanel";
import { ExperiencePanel } from "../../components/admin/ExperiencePanel";
import { MessagesPanel } from "../../components/admin/MessagesPanel";
import { ProfilePanel } from "../../components/admin/ProfilePanel";
import { ProjectsPanel } from "../../components/admin/ProjectsPanel";
import { ResumePanel } from "../../components/admin/ResumePanel";
import { SettingsPanel } from "../../components/admin/SettingsPanel";
import { SkillsPanel } from "../../components/admin/SkillsPanel";

type SectionKey =
  | "overview"
  | "profile"
  | "skills"
  | "projects"
  | "experience"
  | "education"
  | "certificates"
  | "achievements"
  | "resume"
  | "contact"
  | "messages"
  | "theme"
  | "seo"
  | "security";

const MENU_ITEMS: { key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "Dashboard Overview", icon: LayoutDashboard },
  { key: "profile", label: "Profile Management", icon: User },
  { key: "skills", label: "Skills Management", icon: Code2 },
  { key: "projects", label: "Projects Management", icon: FolderGit2 },
  { key: "experience", label: "Experience Management", icon: Briefcase },
  { key: "education", label: "Education Management", icon: GraduationCap },
  { key: "certificates", label: "Certificates Management", icon: Award },
  { key: "achievements", label: "Achievements Management", icon: Trophy },
  { key: "resume", label: "Resume Management", icon: FileText },
  { key: "contact", label: "Contact Info", icon: Mail },
  { key: "messages", label: "Contact Messages", icon: MessageSquare },
  { key: "theme", label: "Website Theme Settings", icon: Palette },
  { key: "seo", label: "SEO Settings", icon: Globe },
  { key: "security", label: "Security & Password", icon: KeyRound },
];

export const AdminDashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { setPreviewMode } = useSettings();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [section, setSection] = useState<SectionKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  const loadOverview = async () => {
    setLoadingOverview(true);
    try {
      setOverview(await adminApi.getOverview());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load overview", "error");
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (section === "overview") {
      void loadOverview();
    }
  }, [section]);

  const handleLogout = async () => {
    await logout();
    showToast("Signed out safely.", "info");
    navigate("/admin/login", { replace: true });
  };

  const handlePreviewSite = () => {
    setPreviewMode(true);
    navigate("/?preview=true");
  };

  const renderSection = () => {
    switch (section) {
      case "profile":
        return <ProfilePanel />;
      case "skills":
        return <SkillsPanel />;
      case "projects":
        return <ProjectsPanel />;
      case "experience":
        return <ExperiencePanel />;
      case "education":
        return <EducationPanel />;
      case "certificates":
        return <CertificatesPanel />;
      case "achievements":
        return <AchievementsPanel />;
      case "resume":
        return <ResumePanel />;
      case "contact":
        return <ContactInfoPanel />;
      case "messages":
        return <MessagesPanel />;
      case "theme":
        return <SettingsPanel mode="theme" />;
      case "seo":
        return <SettingsPanel mode="seo" />;
      case "security":
        return <AccountSecurityPanel />;
      case "overview":
      default:
        if (loadingOverview || !overview) return <LoadingState label="Loading dashboard metrics..." />;
        return (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-display font-bold">Welcome back, {user?.username}</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Manage every section of your portfolio dynamically from one place.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePreviewSite}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl accent-gradient-bg text-white text-sm font-semibold shadow-glow"
              >
                <Eye className="w-4 h-4" />
                Preview Portfolio (With Drafts)
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Projects", val: `${overview.projects_published}/${overview.projects_total}`, target: "projects" as SectionKey },
                { label: "Skills", val: overview.skills_total, target: "skills" as SectionKey },
                { label: "Internships", val: overview.experiences_total, target: "experience" as SectionKey },
                { label: "Unread Messages", val: overview.unread_messages, target: "messages" as SectionKey },
                { label: "Certificates", val: overview.certificates_total, target: "certificates" as SectionKey },
                { label: "Achievements", val: overview.achievements_total, target: "achievements" as SectionKey },
                { label: "Education", val: overview.educations_total, target: "education" as SectionKey },
                { label: "Active Resume", val: overview.active_resume ? "Uploaded" : "None", target: "resume" as SectionKey },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setSection(card.target)}
                  className="glass-card rounded-2xl p-5 text-left hover:border-electric-500/50 transition-all"
                >
                  <p className="text-xs font-mono uppercase text-slate-500 dark:text-slate-400">
                    {card.label}
                  </p>
                  <p className="text-2xl font-display font-bold mt-2">{card.val}</p>
                </button>
              ))}
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg">Recent Contact Messages</h2>
                <button
                  type="button"
                  onClick={() => setSection("messages")}
                  className="text-xs font-semibold text-electric-400 hover:underline"
                >
                  Open Inbox
                </button>
              </div>
              {overview.recent_messages.length === 0 ? (
                <p className="text-sm text-slate-400">No messages received yet.</p>
              ) : (
                <div className="divide-y divide-slate-200/60 dark:divide-slate-800">
                  {overview.recent_messages.map((m) => (
                    <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {m.subject} {!m.is_read && <span className="text-electric-400">• Unread</span>}
                        </p>
                        <p className="text-xs text-slate-400 truncate">
                          {m.name} ({m.email})
                        </p>
                      </div>
                      <span className="text-xs font-mono text-slate-500 shrink-0">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-void text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 glass-panel border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl accent-gradient-bg flex items-center justify-center text-white font-display font-bold text-sm">
              MC
            </div>
            <div>
              <p className="font-display font-bold text-sm">Owner Dashboard</p>
              <p className="text-[11px] font-mono text-slate-400 truncate max-w-[150px]">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {MENU_ITEMS.map((item) => {
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSection(item.key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "accent-gradient-bg text-white shadow-glow"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={handlePreviewSite}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-electric-400 hover:bg-electric-500/10"
          >
            <Eye className="w-4 h-4" />
            Preview Public Site
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 glass-panel border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display font-bold text-sm">
            {MENU_ITEMS.find((m) => m.key === section)?.label}
          </span>
          <button type="button" onClick={handlePreviewSite} className="text-electric-400 text-xs font-semibold">
            Preview
          </button>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">{renderSection()}</main>
      </div>
    </div>
  );
};

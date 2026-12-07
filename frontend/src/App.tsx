import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AuthProvider } from "./context/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import { ToastProvider } from "./context/ToastContext";
import { PublicLayout } from "./components/layout/PublicLayout";
import { HomePage } from "./pages/public/HomePage";
import { AboutPage } from "./pages/public/AboutPage";
import { SkillsPage } from "./pages/public/SkillsPage";
import { ProjectsPage } from "./pages/public/ProjectsPage";
import { ProjectDetailPage } from "./pages/public/ProjectDetailPage";
import { ExperiencePage } from "./pages/public/ExperiencePage";
import { EducationPage } from "./pages/public/EducationPage";
import { CertificatesPage } from "./pages/public/CertificatesPage";
import { AchievementsPage } from "./pages/public/AchievementsPage";
import { ContactPage } from "./pages/public/ContactPage";
import { NotFoundPage } from "./pages/public/NotFoundPage";
import { AdminLoginPage } from "./pages/admin/AdminLoginPage";
import { ForgotPasswordPage } from "./pages/admin/ForgotPasswordPage";
import { ProtectedAdminRoute } from "./pages/admin/ProtectedAdminRoute";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
            <BrowserRouter
              future={{
                v7_startTransition: true,
                v7_relativeSplatPath: true,
              }}
            >
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/skills" element={<SkillsPage />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:slug" element={<ProjectDetailPage />} />
                  <Route path="/experience" element={<ExperiencePage />} />
                  <Route path="/education" element={<EducationPage />} />
                  <Route path="/certificates" element={<CertificatesPage />} />
                  <Route path="/achievements" element={<AchievementsPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/forgot-password" element={<ForgotPasswordPage />} />
                <Route element={<ProtectedAdminRoute />}>
                  <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
};

export default App;

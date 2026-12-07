import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  FolderGit2,
  Github,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Sparkles,
  Trophy,
} from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { getLatestContactLinks, resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Achievement, Project } from "../../types/portfolio";
import { AnimatedCounter } from "../../components/portfolio/SectionHeader";
import { TiltCard } from "../../components/portfolio/TiltCard";
import { LoadingState } from "../../components/common/LoadingState";

export const HomePage: React.FC = () => {
  const { bundle, loadingBundle, previewMode } = useSettings();
  const { showToast } = useToast();
  const reduce = useReducedMotion();

  const [roleIdx, setRoleIdx] = useState(0);
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const profile = bundle?.profile;
  const stats = bundle?.stats;
  const contact = bundle?.contact_info;
  const { githubUrl, linkedinUrl, location } = getLatestContactLinks(profile, contact);
  const roles =
    profile?.animated_roles && profile.animated_roles.length > 0
      ? profile.animated_roles
      : ["Full-Stack Web Developer", "Python & FastAPI Engineer", "Java & DSA Problem Solver"];

  useEffect(() => {
    if (roles.length <= 1) return;
    const id = setInterval(() => {
      setRoleIdx((i) => (i + 1) % roles.length);
    }, 2800);
    return () => clearInterval(id);
  }, [roles.length]);

  useEffect(() => {
    let active = true;
    Promise.all([
      publicApi.getProjects({ featured: true, preview: previewMode }),
      publicApi.getAchievements(previewMode),
    ])
      .then(([projs, achs]) => {
        if (!active) return;
        setFeaturedProjects(projs.slice(0, 4));
        setAchievements(achs.slice(0, 2));
      })
      .catch(() => {
        // handled cleanly by empty sections
      });
    return () => {
      active = false;
    };
  }, [previewMode]);

  const handleResumeDownload = () => {
    if (!bundle?.has_active_resume) {
      showToast("Resume PDF has not been uploaded by the owner yet.", "info");
      return;
    }
    const downloadUrl = resolveMediaUrl("/api/v1/public/resume/download");
    if (downloadUrl) {
      window.open(downloadUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (loadingBundle && !bundle) {
    return <LoadingState label="Loading portfolio..." />;
  }

  const profileImageUrl = resolveMediaUrl(profile?.profile_image_url);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 space-y-24">
      {/* HERO SECTION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center min-h-[calc(100vh-9rem)]">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-7 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-xs font-mono text-electric-600 dark:text-cyber-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{profile?.open_to_work ? "B.Tech IT Student" : profile?.location}</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight leading-[1.1]">
              Hi, I&apos;m{" "}
              <span className="gradient-text">{profile?.full_name || "Muthupandi C"}</span>
            </h1>

            <p className="text-base sm:text-lg font-medium text-slate-700 dark:text-slate-200">
              {profile?.professional_title ||
                "Aspiring Software Developer | Full-Stack Web Development | Python & Java"}
            </p>

            {/* Animated Role Ticker */}
            <div className="h-9 flex items-center gap-2 text-lg sm:text-xl font-display font-semibold text-electric-600 dark:text-electric-400">
              <Sparkles className="w-5 h-5 shrink-0 text-aurora-400" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={roles[roleIdx % roles.length]}
                  initial={reduce ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                >
                  {roles[roleIdx % roles.length]}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
            {profile?.short_intro}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <motion.div whileHover={reduce ? undefined : { scale: 1.03 }} whileTap={reduce ? undefined : { scale: 0.98 }}>
              <Link
                to="/projects"
                className="btn-shine inline-flex items-center gap-2 px-5 py-3 rounded-xl accent-gradient-bg text-white font-semibold text-sm shadow-glow hover:opacity-95 transition-opacity"
              >
                View My Projects
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>

            <motion.button
              type="button"
              whileHover={reduce ? undefined : { scale: 1.03 }}
              whileTap={reduce ? undefined : { scale: 0.98 }}
              onClick={handleResumeDownload}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl glass-card font-semibold text-sm hover:border-electric-500/60 transition-colors"
            >
              <Download className="w-4 h-4 text-electric-500" />
              Download Resume
            </motion.button>

            <motion.div whileHover={reduce ? undefined : { scale: 1.03 }} whileTap={reduce ? undefined : { scale: 0.98 }}>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-semibold text-sm transition-colors"
              >
                <Mail className="w-4 h-4 text-aurora-400" />
                Contact Me
              </Link>
            </motion.div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-sm text-slate-600 dark:text-slate-400">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-electric-400 transition-colors"
              >
                <Github className="w-4 h-4" />
                GitHub
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-electric-400 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
                LinkedIn
              </a>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-cyber-400" />
              {location || "Sivakasi, Tamil Nadu, India"}
            </span>
          </div>
        </motion.div>

        {/* PROFILE CARD / AVATAR */}
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="lg:col-span-5 flex justify-center"
        >
          <TiltCard tiltMax={6} className="w-full max-w-sm rounded-3xl">
            <div className="relative w-full">
              {/* Animated Ambient Halo */}
              <motion.div
                animate={reduce ? undefined : { opacity: [0.28, 0.5, 0.28], scale: [0.98, 1.03, 0.98] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -inset-1.5 rounded-3xl accent-gradient-bg blur-2xl"
              />

              {/* Floating Tech Pills */}
              {!reduce && (
                <>
                  <motion.span
                    animate={{ y: [-5, 5, -5] }}
                    transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card text-xs font-mono text-electric-400 shadow-glow absolute -top-4 -left-4 z-20"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-electric-400" />
                    Python • FastAPI
                  </motion.span>
                  <motion.span
                    animate={{ y: [5, -5, 5] }}
                    transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card text-xs font-mono text-cyber-400 shadow-glow absolute -bottom-3 -right-4 z-20"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-cyber-400" />
                    React • MySQL
                  </motion.span>
                </>
              )}

              <div className="relative glass-card rounded-3xl p-6 space-y-5">
                <div className="aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 via-navy to-slate-900 border border-slate-700/60 flex items-center justify-center relative">
                  {!reduce && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
                      className="absolute w-52 h-52 rounded-full border border-dashed border-electric-400/25 pointer-events-none"
                    />
                  )}
                  {profileImageUrl ? (
                    <img
                      src={profileImageUrl}
                      alt={profile?.full_name || "Muthupandi C"}
                      className="w-full h-full object-cover relative z-10"
                    />
                  ) : (
                    <div className="text-center p-6 relative z-10">
                      <motion.div
                        animate={reduce ? undefined : { y: [-3, 3, -3] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="w-28 h-28 mx-auto rounded-full accent-gradient-bg flex items-center justify-center text-4xl font-display font-bold text-white shadow-glow mb-4 ring-4 ring-electric-500/20"
                      >
                        MC
                      </motion.div>
                      <p className="font-display font-semibold text-slate-200">
                        {profile?.full_name || "Muthupandi C"}
                      </p>
                      <p className="text-xs text-slate-400 font-mono mt-1">
                        {profile?.degree || "B.Tech IT"} • CGPA {profile?.cgpa || "9.17"}
                      </p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/50">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                      <GraduationCap className="w-3.5 h-3.5 text-electric-400" />
                      Degree
                    </div>
                    <p className="font-semibold truncate">{profile?.degree || "B.Tech IT"}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/50">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-1">
                      <Award className="w-3.5 h-3.5 text-cyber-400" />
                      Academic CGPA
                    </div>
                    <p className="font-semibold">{profile?.cgpa || "9.17"} / 10</p>
                  </div>
                </div>
              </div>
            </div>
          </TiltCard>
        </motion.div>
      </section>

      {/* DYNAMIC STATS BAR */}
      {stats && (
        <section aria-label="Portfolio Statistics">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: "Projects Built", value: stats.projects_count, icon: FolderGit2, to: "/projects" },
              { label: "Technical Skills", value: stats.technical_skills_count, icon: Code2, to: "/skills" },
              { label: "Internships", value: stats.internships_count, icon: Briefcase, to: "/experience" },
              { label: "Achievements", value: stats.achievements_count, icon: Trophy, to: "/achievements" },
            ].map((item, idx) => (
              <motion.div
                key={item.label}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ delay: idx * 0.06 }}
              >
                <Link
                  to={item.to}
                  className="block glass-card rounded-2xl p-6 hover:border-electric-500/50 transition-all group"
                >
                  <item.icon className="w-6 h-6 text-electric-500 dark:text-cyber-400 mb-3 group-hover:scale-110 transition-transform" />
                  <div className="text-3xl sm:text-4xl font-display font-bold">
                    <AnimatedCounter value={item.value} />+
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{item.label}</p>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PROJECTS */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-electric-600 dark:text-cyber-400">
              Selected Engineering Work
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold mt-1">
              Featured Projects
            </h2>
          </div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-electric-600 dark:text-electric-400 hover:underline"
          >
            Explore all projects
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredProjects.map((project, idx) => {
            const thumb = resolveMediaUrl(project.thumbnail_url);
            return (
              <motion.article
                key={project.id}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ delay: idx * 0.06 }}
              >
                <TiltCard className="glass-card rounded-2xl overflow-hidden flex flex-col h-full hover:border-electric-500/50 transition-all group">
                <div className="h-44 bg-gradient-to-br from-slate-800 via-navy to-slate-900 relative overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-center">
                      <span className="font-display font-bold text-xl text-slate-200/90">
                        {project.title}
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-md text-[11px] font-mono text-cyber-400 border border-slate-700/60">
                    {project.category}
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-xl font-display font-bold group-hover:text-electric-400 transition-colors">
                    <Link to={`/projects/${project.slug}`}>{project.title}</Link>
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 line-clamp-2 flex-1">
                    {project.short_description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 5).map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 rounded-md text-xs font-mono bg-electric-500/10 text-electric-600 dark:text-electric-300 border border-electric-500/20"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-sm">
                    <Link
                      to={`/projects/${project.slug}`}
                      className="inline-flex items-center gap-1 font-semibold text-electric-600 dark:text-electric-400 hover:underline"
                    >
                      Project Details <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <div className="flex items-center gap-3">
                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-500 hover:text-white"
                          aria-label={`${project.title} GitHub`}
                        >
                          <Github className="w-4 h-4" />
                        </a>
                      )}
                      {project.live_demo_url && (
                        <a
                          href={project.live_demo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-500 hover:text-white"
                          aria-label={`${project.title} Live Demo`}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                </TiltCard>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* ACHIEVEMENT SPOTLIGHT & CTA */}
      {achievements.length > 0 && (
        <motion.section
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          className="glass-card rounded-3xl p-8 sm:p-10 relative overflow-hidden"
        >
          <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-aurora-500/15 blur-3xl pointer-events-none" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-500">
                <Trophy className="w-4 h-4" />
                Recent Recognition
              </div>
              <h2 className="text-2xl sm:text-3xl font-display font-bold">
                {achievements[0].title}
              </h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {achievements[0].description}
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link
                to="/contact"
                className="btn-shine inline-flex items-center gap-2 px-6 py-3.5 rounded-xl accent-gradient-bg text-white font-semibold shadow-glow hover:opacity-95 transition-opacity"
              >
                Let&apos;s Work Together
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </motion.section>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ExternalLink, Github, Search, Star } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import type { Project } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { TiltCard } from "../../components/portfolio/TiltCard";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const ProjectsPage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await publicApi.getProjects({ preview: previewMode });
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
  }, [previewMode]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(projects.map((p) => p.category)));
    return ["All", ...cats];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (featuredOnly && !p.is_featured) return false;
      if (q) {
        const hay = `${p.title} ${p.short_description} ${p.category} ${p.technologies.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, category, featuredOnly, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Engineering Showcase"
        title="Projects"
        subtitle="Full-stack web systems, AI-driven platforms, cybersecurity tools, and IoT digital twins."
      />

      <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center mb-10">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                category === cat
                  ? "accent-gradient-bg text-white shadow-glow"
                  : "glass-card text-slate-600 dark:text-slate-300 hover:border-electric-500/50"
              }`}
            >
              {cat}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFeaturedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
              featuredOnly
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "glass-card text-slate-600 dark:text-slate-300"
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Featured
          </button>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or tech (e.g. FastAPI)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-card text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading projects..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProjects} />
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-500">
          No projects match your current search or filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {filtered.map((project, idx) => {
            const thumb = resolveMediaUrl(project.thumbnail_url);
            return (
              <motion.article
                key={project.id}
                layout={!reduce}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.05, 0.25) }}
              >
                <TiltCard className="glass-card rounded-2xl overflow-hidden flex flex-col h-full hover:border-electric-500/50 transition-all group">
                <Link
                  to={`/projects/${project.slug}`}
                  className="h-52 bg-gradient-to-br from-slate-800 via-navy to-slate-900 relative overflow-hidden block"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-center">
                      <span className="font-display font-bold text-2xl text-slate-100">
                        {project.title}
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/75 backdrop-blur-md text-[11px] font-mono text-cyber-400 border border-slate-700/60">
                      {project.category}
                    </span>
                    {project.is_featured && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 backdrop-blur-md text-[11px] font-mono text-amber-300 border border-amber-500/40">
                        Featured
                      </span>
                    )}
                    {!project.is_published && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-[11px] font-mono text-rose-300 border border-rose-500/40">
                        Draft
                      </span>
                    )}
                  </div>
                </Link>

                <div className="p-6 flex-1 flex flex-col">
                  <h2 className="text-xl font-display font-bold group-hover:text-electric-400 transition-colors">
                    <Link to={`/projects/${project.slug}`}>{project.title}</Link>
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed flex-1">
                    {project.short_description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {project.technologies.map((tech) => (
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
                      className="inline-flex items-center gap-1.5 font-semibold text-electric-600 dark:text-electric-400 hover:underline"
                    >
                      View Case Study
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <div className="flex items-center gap-3">
                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-electric-400"
                        >
                          <Github className="w-4 h-4" />
                          Code
                        </a>
                      )}
                      {project.live_demo_url && (
                        <a
                          href={project.live_demo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-cyber-400"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Live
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
      )}
    </div>
  );
};

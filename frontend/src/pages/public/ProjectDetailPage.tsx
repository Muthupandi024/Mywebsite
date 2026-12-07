import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, Github, Layers } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import type { Project } from "../../types/portfolio";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { previewMode } = useSettings();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    publicApi
      .getProjectBySlug(slug, previewMode)
      .then(setProject)
      .catch((err) => setError(err instanceof Error ? err.message : "Project not found."))
      .finally(() => setLoading(false));
  }, [slug, previewMode]);

  if (loading) return <LoadingState label="Loading project details..." />;
  if (error || !project) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14">
        <ErrorState message={error || "Project not found."} />
        <div className="text-center mt-4">
          <Link to="/projects" className="text-electric-400 hover:underline text-sm font-medium">
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const thumb = resolveMediaUrl(project.thumbnail_url);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <Link
        to="/projects"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-electric-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Projects
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-3xl overflow-hidden"
      >
        {thumb && (
          <div className="max-h-[420px] overflow-hidden bg-slate-900 border-b border-slate-800">
            <img src={thumb} alt={project.title} className="w-full h-full object-cover" />
          </div>
        )}

        <div className="p-7 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-electric-500/15 text-electric-500 dark:text-cyber-400 text-xs font-mono">
              <Layers className="w-3.5 h-3.5" />
              {project.category}
            </span>
            {project.is_featured && (
              <span className="px-3 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-mono">
                Featured Project
              </span>
            )}
            {!project.is_published && (
              <span className="px-3 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-xs font-mono">
                Draft Preview
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-bold">{project.title}</h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {project.short_description}
          </p>

          <div className="flex flex-wrap gap-3">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl glass-card font-semibold text-sm hover:border-electric-500/60"
              >
                <Github className="w-4 h-4" />
                Source Code
              </a>
            )}
            {project.live_demo_url && (
              <a
                href={project.live_demo_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl accent-gradient-bg text-white font-semibold text-sm shadow-glow"
              >
                <ExternalLink className="w-4 h-4" />
                Live Demo
              </a>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
            <h2 className="text-lg font-display font-bold">Architecture & Overview</h2>
            <div className="text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
              {project.full_description}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800">
            <h2 className="text-sm font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Technologies Used
            </h2>
            <div className="flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono bg-electric-500/10 text-electric-600 dark:text-electric-300 border border-electric-500/20"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {project.gallery_images && project.gallery_images.length > 0 && (
            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
              <h2 className="text-sm font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Gallery
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {project.gallery_images.map((imgUrl, idx) => {
                  const full = resolveMediaUrl(imgUrl);
                  return full ? (
                    <img
                      key={idx}
                      src={full}
                      alt={`${project.title} screenshot ${idx + 1}`}
                      className="rounded-xl border border-slate-800 object-cover w-full h-56"
                    />
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Briefcase, Calendar, MapPin } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { useSettings } from "../../context/SettingsContext";
import type { Experience } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const ExperiencePage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [items, setItems] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await publicApi.getExperiences(previewMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load experience.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [previewMode]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Career & Internships"
        title="Experience"
        subtitle="Hands-on industry and AICTE internships across full-stack web design, AI, and machine learning."
      />

      {loading ? (
        <LoadingState label="Loading internships..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-500">
          No experience records published yet.
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 border-l-2 border-electric-500/30 space-y-8">
          {items.map((exp, idx) => (
            <motion.article
              key={exp.id}
              initial={reduce ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(idx * 0.08, 0.3) }}
              className="relative glass-card rounded-2xl p-6 sm:p-8 hover:border-electric-500/50 transition-colors"
            >
              <span className="absolute -left-[33px] sm:-left-[41px] top-7 w-4 h-4 rounded-full accent-gradient-bg ring-4 ring-slate-50 dark:ring-void">
                {!reduce && idx === 0 && (
                  <span className="absolute inset-0 rounded-full bg-electric-400 animate-ping opacity-55" />
                )}
              </span>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-display font-bold">{exp.role_title}</h2>
                    {!exp.is_published && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <p className="text-electric-600 dark:text-electric-400 font-semibold flex items-center gap-2 mt-0.5">
                    <Briefcase className="w-4 h-4 shrink-0" />
                    {exp.organization}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                    <Calendar className="w-3.5 h-3.5 text-cyber-400" />
                    {exp.start_date} – {exp.is_current ? "Present" : exp.end_date}
                  </span>
                  {exp.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {exp.location}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                {exp.description}
              </p>

              {exp.skills_learned.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Key Skills & Outcomes
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {exp.skills_learned.map((sk) => (
                      <li key={sk} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyber-400" />
                        {sk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {exp.technologies.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                  {exp.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md text-xs font-mono bg-electric-500/10 text-electric-600 dark:text-electric-300 border border-electric-500/20"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
};

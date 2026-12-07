import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Award, Calendar, GraduationCap, MapPin } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { useSettings } from "../../context/SettingsContext";
import type { Education } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const EducationPage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await publicApi.getEducations(previewMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load education.");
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
        eyebrow="Academic Background"
        title="Education"
        subtitle="Strong academic foundation in Information Technology, Algorithms, OOP, and Database Systems."
      />

      {loading ? (
        <LoadingState label="Loading education timeline..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          {items.map((edu, idx) => (
            <motion.article
              key={edu.id}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.08, 0.3) }}
              className="glass-card rounded-2xl p-6 sm:p-8"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-2xl bg-electric-500/15 text-electric-500 dark:text-cyber-400 shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-display font-bold">{edu.degree}</h2>
                      {!edu.is_published && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">
                          DRAFT
                        </span>
                      )}
                    </div>
                    <p className="text-base font-medium text-electric-600 dark:text-electric-400 mt-0.5">
                      {edu.institution}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {edu.start_date} – {edu.end_date}
                      </span>
                      {edu.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {edu.location}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {edu.score_value && (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-500 font-semibold text-sm self-start">
                    <Award className="w-4 h-4" />
                    <span>
                      {edu.score_label || "Score"}: {edu.score_value}
                    </span>
                  </div>
                )}
              </div>

              {edu.description && (
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed pl-0 sm:pl-16">
                  {edu.description}
                </p>
              )}
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
};

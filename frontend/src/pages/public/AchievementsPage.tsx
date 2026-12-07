import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Calendar, Sparkles, Trophy } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import type { Achievement } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { TiltCard } from "../../components/portfolio/TiltCard";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const AchievementsPage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await publicApi.getAchievements(previewMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load achievements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [previewMode]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Honors & Awards"
        title="Achievements"
        subtitle="National symposium wins, technical competition awards, and milestone recognitions."
      />

      {loading ? (
        <LoadingState label="Loading achievements..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {items.map((ach, idx) => {
            const img = resolveMediaUrl(ach.image_url);
            return (
              <motion.article
                key={ach.id}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.08, 0.3) }}
              >
                <TiltCard className="glass-card rounded-2xl overflow-hidden flex flex-col h-full hover:border-amber-500/40 transition-colors">
                {img && (
                  <div className="h-52 bg-slate-900 overflow-hidden">
                    <img src={img} alt={ach.title} className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-7 space-y-4 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 text-xs font-semibold border border-amber-500/30">
                      <Trophy className="w-3.5 h-3.5" />
                      {ach.prize_or_rank || "Award"}
                    </span>
                    {ach.date_str && (
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {ach.date_str}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-xl font-display font-bold">{ach.title}</h2>
                    {ach.organizer && (
                      <p className="text-sm font-semibold text-electric-600 dark:text-cyber-400 mt-1 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        {ach.organizer}
                      </p>
                    )}
                  </div>

                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ach.description}
                  </p>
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

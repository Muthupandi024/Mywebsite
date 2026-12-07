import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { useSettings } from "../../context/SettingsContext";
import { SKILL_CATEGORIES, type Skill } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { DynamicIcon } from "../../components/common/DynamicIcon";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const SkillsPage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [search, setSearch] = useState("");

  const fetchSkills = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await publicApi.getSkills(previewMode);
      setSkills(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load skills.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchSkills();
  }, [previewMode]);

  const categories = useMemo(() => {
    const present = Array.from(new Set(skills.map((s) => s.category)));
    const ordered = SKILL_CATEGORIES.filter((c) => present.includes(c));
    const extras = present.filter((c) => !SKILL_CATEGORIES.includes(c as never));
    return ["All", ...ordered, ...extras];
  }, [skills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (activeCategory !== "All" && s.category !== activeCategory) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [skills, activeCategory, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, Skill[]>();
    for (const skill of filtered) {
      const list = map.get(skill.category) || [];
      list.push(skill);
      map.set(skill.category, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Technical Arsenal"
        title="Skills & Capabilities"
        subtitle="Core languages, frameworks, computer science fundamentals, platforms, and soft skills managed dynamically."
      />

      <div className="flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center mb-10">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                activeCategory === cat
                  ? "accent-gradient-bg text-white shadow-glow"
                  : "glass-card text-slate-600 dark:text-slate-300 hover:border-electric-500/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter skills..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-card text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading skills..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchSkills} />
      ) : grouped.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-500">
          No skills match the selected filter.
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map(([category, items]) => (
            <section key={category} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-display font-bold">{category}</h2>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {items.length} {items.length === 1 ? "skill" : "skills"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {items.map((skill, idx) => (
                  <motion.div
                    key={skill.id}
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={reduce ? undefined : { y: -4, scale: 1.02 }}
                    transition={{ delay: Math.min(idx * 0.025, 0.25), duration: 0.25 }}
                    className="glass-card rounded-2xl p-4 hover:border-electric-500/50 hover:shadow-glow transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-electric-500/10 text-electric-600 dark:text-cyber-400 group-hover:scale-110 transition-transform">
                        <DynamicIcon name={skill.icon_name} className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{skill.name}</p>
                        {!skill.is_published && (
                          <span className="text-[10px] font-mono text-amber-400">DRAFT</span>
                        )}
                      </div>
                    </div>

                    {skill.show_proficiency && skill.proficiency !== null && (
                      <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <span>Proficiency</span>
                          <span className="font-mono">{skill.proficiency}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <motion.div
                            initial={reduce ? { width: `${skill.proficiency}%` } : { width: 0 }}
                            whileInView={{ width: `${skill.proficiency}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7 }}
                            className="h-full accent-gradient-bg rounded-full"
                          />
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Award,
  Briefcase,
  Code2,
  Compass,
  FolderGit2,
  GraduationCap,
  MapPin,
  Trophy,
} from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { AnimatedCounter, SectionHeader } from "../../components/portfolio/SectionHeader";
import { LoadingState } from "../../components/common/LoadingState";

export const AboutPage: React.FC = () => {
  const { bundle, loadingBundle } = useSettings();
  const reduce = useReducedMotion();

  if (loadingBundle && !bundle) {
    return <LoadingState label="Loading profile..." />;
  }

  const profile = bundle?.profile;
  const stats = bundle?.stats;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      <SectionHeader
        eyebrow="About Me"
        title={profile?.full_name || "Muthupandi C"}
        subtitle={profile?.professional_title}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 glass-card rounded-3xl p-7 sm:p-9 space-y-6"
        >
          <h2 className="text-xl font-display font-bold">Professional Summary</h2>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {profile?.summary}
          </p>

          {profile?.career_interests && profile.career_interests.length > 0 && (
            <div className="pt-2">
              <h3 className="text-sm font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyber-400" />
                Career Interests
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.career_interests.map((interest) => (
                  <span
                    key={interest}
                    className="px-3 py-1.5 rounded-xl text-sm bg-electric-500/10 text-electric-700 dark:text-electric-300 border border-electric-500/20"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="glass-card rounded-3xl p-7 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-electric-500/15 text-electric-400">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg">Education Snapshot</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {profile?.education_duration}
                </p>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-semibold text-base">{profile?.degree}</p>
              <p className="text-slate-600 dark:text-slate-300">{profile?.college}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-semibold">
                  <Award className="w-4 h-4" />
                  CGPA: {profile?.cgpa}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <MapPin className="w-4 h-4 text-cyber-400" />
                  {profile?.location}
                </span>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-7 flex flex-wrap gap-3">
            <Link
              to="/projects"
              className="flex-1 text-center px-4 py-2.5 rounded-xl accent-gradient-bg text-white font-semibold text-sm shadow-glow"
            >
              View Projects
            </Link>
            <Link
              to="/skills"
              className="flex-1 text-center px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-sm"
            >
              Technical Skills
            </Link>
          </div>
        </motion.div>
      </div>

      {/* DYNAMIC DATABASE STATS */}
      {stats && (
        <section>
          <h2 className="text-xl font-display font-bold mb-6">
            Live Portfolio Metrics (Calculated from Database)
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: "Projects", value: stats.projects_count, icon: FolderGit2 },
              { label: "Technical Skills", value: stats.technical_skills_count, icon: Code2 },
              { label: "Internships", value: stats.internships_count, icon: Briefcase },
              { label: "Achievements", value: stats.achievements_count, icon: Trophy },
            ].map((stat) => (
              <div key={stat.label} className="glass-card rounded-2xl p-6">
                <stat.icon className="w-6 h-6 text-electric-500 dark:text-cyber-400 mb-3" />
                <div className="text-3xl sm:text-4xl font-display font-bold">
                  <AnimatedCounter value={stat.value} />
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

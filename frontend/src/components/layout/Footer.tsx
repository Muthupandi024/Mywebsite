import React from "react";
import { Link } from "react-router-dom";
import { Github, Linkedin, Mail, MapPin, ShieldCheck } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";

export const Footer: React.FC = () => {
  const { bundle } = useSettings();
  const profile = bundle?.profile;
  const contact = bundle?.contact_info;

  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-void/80 backdrop-blur-md mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg accent-gradient-bg flex items-center justify-center text-white font-display font-bold text-xs">
                MC
              </div>
              <span className="font-display font-bold text-lg">
                {profile?.full_name || "Muthupandi C"}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm leading-relaxed">
              {profile?.short_intro ||
                "Full-Stack Software Developer building scalable web, AI, and cybersecurity solutions."}
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Navigation
            </h4>
            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
              <Link to="/about" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">About</Link>
              <Link to="/skills" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">Skills</Link>
              <Link to="/projects" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">Projects</Link>
              <Link to="/experience" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">Experience</Link>
              <Link to="/certificates" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">Certificates</Link>
              <Link to="/contact" className="text-slate-600 dark:text-slate-300 hover:text-electric-400">Contact</Link>
            </div>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
              Connect
            </h4>
            <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-electric-400 shrink-0" />
                <span>{contact?.location || profile?.location || "Sivakasi, Tamil Nadu, India"}</span>
              </p>
              {contact?.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center gap-2 hover:text-electric-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-electric-400 shrink-0" />
                  <span>{contact.email}</span>
                </a>
              )}
              <div className="flex items-center gap-3 pt-2">
                {(contact?.github_url || profile?.github_url) && (
                  <a
                    href={contact?.github_url || profile?.github_url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub"
                    className="p-2 rounded-lg glass-card hover:text-electric-400 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}
                {(contact?.linkedin_url || profile?.linkedin_url) && (
                  <a
                    href={contact?.linkedin_url || profile?.linkedin_url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                    className="p-2 rounded-lg glass-card hover:text-electric-400 transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} {profile?.full_name || "Muthupandi C"}. Built with React, TypeScript, FastAPI & MySQL.
          </p>
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 hover:text-electric-400 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Owner Portal
          </Link>
        </div>
      </div>
    </footer>
  );
};

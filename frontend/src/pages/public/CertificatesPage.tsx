import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Award, ExternalLink, FileText, X } from "lucide-react";
import { publicApi } from "../../api/publicApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import type { Certificate } from "../../types/portfolio";
import { SectionHeader } from "../../components/portfolio/SectionHeader";
import { ErrorState, LoadingState } from "../../components/common/LoadingState";

export const CertificatesPage: React.FC = () => {
  const { previewMode } = useSettings();
  const reduce = useReducedMotion();

  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Certificate | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setCerts(await publicApi.getCertificates(previewMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load certificates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [previewMode]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Verified Credentials"
        title="Certificates"
        subtitle="Industry certifications across Cloud AI Foundations, Web Development, Python, Flask, and Artificial Intelligence."
      />

      {loading ? (
        <LoadingState label="Loading certificates..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {certs.map((cert, idx) => {
            const mediaUrl = resolveMediaUrl(cert.file_url);
            return (
              <motion.article
                key={cert.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.05, 0.25) }}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between hover:border-electric-500/50 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-electric-500/15 text-electric-500 dark:text-cyber-400">
                      <Award className="w-6 h-6" />
                    </div>
                    {cert.issue_date && (
                      <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        {cert.issue_date}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display font-bold text-lg leading-snug">{cert.title}</h2>
                  <p className="text-sm font-semibold text-electric-600 dark:text-electric-400 mt-1">
                    {cert.issuer}
                  </p>
                  {cert.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                      {cert.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3 text-xs font-semibold">
                  {mediaUrl ? (
                    <button
                      type="button"
                      onClick={() => setSelected(cert)}
                      className="inline-flex items-center gap-1.5 text-electric-600 dark:text-cyber-400 hover:underline"
                    >
                      <FileText className="w-4 h-4" />
                      View Certificate
                    </button>
                  ) : (
                    <span className="text-slate-400 font-normal">Credential Verified</span>
                  )}

                  {cert.credential_url && (
                    <a
                      href={cert.credential_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-electric-400"
                    >
                      Verify
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Certificate Preview Modal */}
      <AnimatePresence>
        {selected && selected.file_url && (
          <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl glass-panel rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-lg">{selected.title}</h3>
                  <p className="text-xs text-slate-400">{selected.issuer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="p-2 rounded-lg hover:bg-slate-800"
                  aria-label="Close certificate preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 bg-slate-950 max-h-[75vh] overflow-auto flex justify-center">
                {selected.file_type === "pdf" ? (
                  <iframe
                    src={resolveMediaUrl(selected.file_url) || ""}
                    title={selected.title}
                    className="w-full h-[68vh] rounded-lg"
                  />
                ) : (
                  <img
                    src={resolveMediaUrl(selected.file_url) || ""}
                    alt={selected.title}
                    className="max-h-[68vh] rounded-lg object-contain"
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

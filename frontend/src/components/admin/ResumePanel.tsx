import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, FileText, Trash2, Upload } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { ResumeFile } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, inputCls, labelCls } from "./AdminShared";

export const ResumePanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [items, setItems] = useState<ResumeFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("Muthupandi C Resume");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ResumeFile | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listResumes());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load resumes", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      showToast("Please select a PDF resume file.", "error");
      return;
    }
    setUploading(true);
    try {
      await adminApi.uploadResume(title, file, true);
      showToast("Resume uploaded and set as active!", "success");
      setFile(null);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Resume upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleActivate = async (id: number) => {
    try {
      await adminApi.activateResume(id);
      showToast("Active resume updated.", "success");
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to activate resume", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteResume(deleteTarget.id);
      showToast("Resume deleted.", "success");
      setDeleteTarget(null);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  if (loading) return <LoadingState label="Loading resumes..." />;

  return (
    <div className="space-y-6">
      <form onSubmit={handleUpload} className="glass-card rounded-2xl p-6 space-y-4">
        <h2 className="text-xl font-display font-bold">Resume Management</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Upload your latest PDF resume. The active resume is served via the &quot;Download Resume&quot; button on the public portfolio.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Resume Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>PDF File *</label>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className={inputCls}
            />
          </div>
        </div>

        <button type="submit" disabled={uploading} className={btnPrimaryCls}>
          <Upload className="w-4 h-4" />
          {uploading ? "Uploading..." : "Upload & Set Active"}
        </button>
      </form>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
            No resume uploaded yet. Upload a PDF above to enable public resume downloads.
          </div>
        ) : (
          items.map((r) => (
            <div key={r.id} className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-electric-500/15 text-electric-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm">{r.title}</h3>
                    {r.is_active && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[11px] font-mono">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {r.original_filename} • {(r.file_size_bytes / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!r.is_active && (
                  <button
                    type="button"
                    onClick={() => handleActivate(r.id)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-400 text-xs font-semibold hover:bg-emerald-600/30"
                  >
                    Set Active
                  </button>
                )}
                <a
                  href={resolveMediaUrl(r.file_url) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
                  title="Preview PDF"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(r)}
                  className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume"
        message={`Delete "${deleteTarget?.title}" (${deleteTarget?.original_filename})?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

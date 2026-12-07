import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, FileText, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Certificate, CertificatePayload } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  FileUploadButton,
  inputCls,
  labelCls,
  ReorderButtons,
} from "./AdminShared";

const EMPTY_CERT: CertificatePayload = {
  title: "",
  issuer: "",
  issue_date: "",
  credential_id: "",
  credential_url: null,
  file_url: null,
  file_type: null,
  description: "",
  display_order: 0,
  is_published: true,
};

export const CertificatesPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [items, setItems] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CertificatePayload>(EMPTY_CERT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Certificate | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listCertificates());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load certificates", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await adminApi.updateCertificate(editingId, form);
        showToast("Certificate updated.", "success");
      } else {
        await adminApi.createCertificate(form);
        showToast("Certificate added.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save certificate", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteCertificate(deleteTarget.id);
      showToast("Certificate deleted.", "success");
      setDeleteTarget(null);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= items.length) return;
    const next = [...items];
    [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
    const payload = next.map((it, i) => ({ id: it.id, display_order: i + 1 }));
    setItems(next.map((it, i) => ({ ...it, display_order: i + 1 })));
    try {
      await adminApi.reorderCertificates(payload);
      await reloadBundle();
      showToast("Order updated.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading certificates..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Certificates Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload certificate images or PDFs, credential links, and manage display order.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/certificates?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" /> Preview
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...EMPTY_CERT, display_order: items.length + 1 });
              setShowForm(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="w-4 h-4" /> Add Certificate
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Certificate Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Issuer *</label>
              <input
                type="text"
                required
                value={form.issuer}
                onChange={(e) => setForm({ ...form, issuer: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Issue Date</label>
              <input
                type="text"
                value={form.issue_date || ""}
                onChange={(e) => setForm({ ...form, issue_date: e.target.value || null })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Credential ID</label>
              <input
                type="text"
                value={form.credential_id || ""}
                onChange={(e) => setForm({ ...form, credential_id: e.target.value || null })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Verification URL</label>
            <input
              type="url"
              value={form.credential_url || ""}
              onChange={(e) => setForm({ ...form, credential_url: e.target.value || null })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={2}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value || null })}
              className={inputCls}
            />
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Certificate File (Image or PDF)
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <FileUploadButton
                category="certificates"
                allowPdf
                accept="image/*,application/pdf"
                label="Upload Image or PDF"
                onUploaded={(res) =>
                  setForm({ ...form, file_url: res.url, file_type: res.file_type })
                }
              />
              {form.file_url && (
                <a
                  href={resolveMediaUrl(form.file_url) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-cyber-400 underline"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Attached ({form.file_type})
                </a>
              )}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            Published
          </label>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : "Save Certificate"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((c, idx) => (
          <div key={c.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <ReorderButtons index={idx} total={items.length} onMove={(d) => void handleMove(idx, d)} />
              <div>
                <h3 className="font-display font-bold">{c.title}</h3>
                <p className="text-sm text-electric-400">
                  {c.issuer} {c.issue_date ? `• ${c.issue_date}` : ""}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(c.id);
                  const { id: _i, created_at: _c, updated_at: _u, ...rest } = c;
                  setForm(rest);
                  setShowForm(true);
                }}
                className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Certificate"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Education, EducationPayload } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, btnSecondaryCls, inputCls, labelCls, ReorderButtons } from "./AdminShared";

const EMPTY_EDU: EducationPayload = {
  degree: "",
  field_of_study: "",
  institution: "",
  location: "",
  start_date: "",
  end_date: "",
  score_label: "CGPA",
  score_value: "",
  description: "",
  display_order: 0,
  is_published: true,
};

export const EducationPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<EducationPayload>(EMPTY_EDU);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Education | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listEducations());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load education", "error");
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
        await adminApi.updateEducation(editingId, form);
        showToast("Education updated.", "success");
      } else {
        await adminApi.createEducation(form);
        showToast("Education added.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save education", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteEducation(deleteTarget.id);
      showToast("Education entry deleted.", "success");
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
      await adminApi.reorderEducations(payload);
      await reloadBundle();
      showToast("Order updated.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading education..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Education Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Update degrees, institutions, durations, CGPA, and HSC percentages.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/education?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" /> Preview
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...EMPTY_EDU, display_order: items.length + 1 });
              setShowForm(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="w-4 h-4" /> Add Education
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Degree / Qualification *</label>
              <input
                type="text"
                required
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Institution *</label>
              <input
                type="text"
                required
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Start Date *</label>
              <input
                type="text"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>End Date *</label>
              <input
                type="text"
                required
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Score Label (e.g. CGPA / Percentage)</label>
              <input
                type="text"
                value={form.score_label || ""}
                onChange={(e) => setForm({ ...form, score_label: e.target.value || null })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Score Value (e.g. 9.17 / 83%)</label>
              <input
                type="text"
                value={form.score_value || ""}
                onChange={(e) => setForm({ ...form, score_value: e.target.value || null })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Location</label>
            <input
              type="text"
              value={form.location || ""}
              onChange={(e) => setForm({ ...form, location: e.target.value || null })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={3}
              value={form.description || ""}
              onChange={(e) => setForm({ ...form, description: e.target.value || null })}
              className={inputCls}
            />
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
              {saving ? "Saving..." : "Save Education"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((edu, idx) => (
          <div key={edu.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <ReorderButtons index={idx} total={items.length} onMove={(d) => void handleMove(idx, d)} />
              <div>
                <h3 className="font-display font-bold">{edu.degree}</h3>
                <p className="text-sm text-electric-400">{edu.institution}</p>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  {edu.start_date} – {edu.end_date}
                  {edu.score_value ? ` • ${edu.score_label}: ${edu.score_value}` : ""}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(edu.id);
                  const { id: _i, created_at: _c, updated_at: _u, ...rest } = edu;
                  setForm(rest);
                  setShowForm(true);
                }}
                className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(edu)}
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
        title="Delete Education Entry"
        message={`Delete "${deleteTarget?.degree}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

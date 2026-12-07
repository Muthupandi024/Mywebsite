import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Experience, ExperiencePayload } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, btnSecondaryCls, inputCls, labelCls, ReorderButtons, TagListInput } from "./AdminShared";

const EMPTY_EXP: ExperiencePayload = {
  role_title: "",
  organization: "",
  location: "Remote",
  start_date: "",
  end_date: "",
  is_current: false,
  description: "",
  skills_learned: [],
  technologies: [],
  display_order: 0,
  is_published: true,
};

export const ExperiencePanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [items, setItems] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ExperiencePayload>(EMPTY_EXP);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Experience | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listExperiences());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load experiences", "error");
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
        await adminApi.updateExperience(editingId, form);
        showToast("Experience updated.", "success");
      } else {
        await adminApi.createExperience(form);
        showToast("Experience added.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save experience", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteExperience(deleteTarget.id);
      showToast("Experience deleted.", "success");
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
      await adminApi.reorderExperiences(payload);
      await reloadBundle();
      showToast("Order updated.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading experiences..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Experience & Internships</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage internships, roles, skills learned, and timeline order.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/experience?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" /> Preview
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...EMPTY_EXP, display_order: items.length + 1 });
              setShowForm(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="w-4 h-4" /> Add Internship
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Role Title *</label>
              <input
                type="text"
                required
                value={form.role_title}
                onChange={(e) => setForm({ ...form, role_title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Organization *</label>
              <input
                type="text"
                required
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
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
                placeholder="e.g. July 2025"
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
                placeholder="e.g. August 2025"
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
            <label className={labelCls}>Description *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </div>

          <TagListInput
            label="Skills Learned"
            values={form.skills_learned}
            onChange={(skills_learned) => setForm({ ...form, skills_learned })}
          />
          <TagListInput
            label="Technologies Used"
            values={form.technologies}
            onChange={(technologies) => setForm({ ...form, technologies })}
          />

          <div className="flex gap-6">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_current}
                onChange={(e) => setForm({ ...form, is_current: e.target.checked })}
              />
              Currently Working Here
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              Published
            </label>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : "Save Experience"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((exp, idx) => (
          <div key={exp.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <ReorderButtons index={idx} total={items.length} onMove={(d) => void handleMove(idx, d)} />
              <div>
                <h3 className="font-display font-bold">{exp.role_title}</h3>
                <p className="text-sm text-electric-400">{exp.organization}</p>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  {exp.start_date} – {exp.is_current ? "Present" : exp.end_date}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(exp.id);
                  const { id: _i, created_at: _c, updated_at: _u, ...rest } = exp;
                  setForm(rest);
                  setShowForm(true);
                }}
                className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(exp)}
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
        title="Delete Experience"
        message={`Delete "${deleteTarget?.role_title}" at ${deleteTarget?.organization}?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

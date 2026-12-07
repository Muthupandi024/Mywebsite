import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Achievement, AchievementPayload } from "../../types/portfolio";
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

const EMPTY_ACH: AchievementPayload = {
  title: "",
  event_name: "",
  organizer: "",
  date_str: "",
  prize_or_rank: "",
  description: "",
  image_url: null,
  display_order: 0,
  is_published: true,
};

export const AchievementsPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AchievementPayload>(EMPTY_ACH);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listAchievements());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load achievements", "error");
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
        await adminApi.updateAchievement(editingId, form);
        showToast("Achievement updated.", "success");
      } else {
        await adminApi.createAchievement(form);
        showToast("Achievement added.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save achievement", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteAchievement(deleteTarget.id);
      showToast("Achievement deleted.", "success");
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
      await adminApi.reorderAchievements(payload);
      await reloadBundle();
      showToast("Order updated.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading achievements..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Achievements Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showcase competition wins, prizes, and upload supporting photos.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/achievements?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" /> Preview
          </a>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm({ ...EMPTY_ACH, display_order: items.length + 1 });
              setShowForm(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="w-4 h-4" /> Add Achievement
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Event Name</label>
              <input
                type="text"
                value={form.event_name || ""}
                onChange={(e) => setForm({ ...form, event_name: e.target.value || null })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Organizer</label>
              <input
                type="text"
                value={form.organizer || ""}
                onChange={(e) => setForm({ ...form, organizer: e.target.value || null })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Prize or Rank</label>
              <input
                type="text"
                value={form.prize_or_rank || ""}
                onChange={(e) => setForm({ ...form, prize_or_rank: e.target.value || null })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Date</label>
            <input
              type="text"
              value={form.date_str || ""}
              onChange={(e) => setForm({ ...form, date_str: e.target.value || null })}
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

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Supporting Image
            </p>
            {form.image_url && (
              <img
                src={resolveMediaUrl(form.image_url) || ""}
                alt="Achievement"
                className="h-32 rounded-lg object-cover"
              />
            )}
            <FileUploadButton
              category="achievements"
              label="Upload Image"
              onUploaded={(res) => setForm({ ...form, image_url: res.url })}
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
              {saving ? "Saving..." : "Save Achievement"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((ach, idx) => (
          <div key={ach.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <ReorderButtons index={idx} total={items.length} onMove={(d) => void handleMove(idx, d)} />
              <div>
                <h3 className="font-display font-bold">{ach.title}</h3>
                <p className="text-sm text-amber-400">{ach.prize_or_rank}</p>
                <p className="text-xs text-slate-400 mt-1">{ach.organizer}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(ach.id);
                  const { id: _i, created_at: _c, updated_at: _u, ...rest } = ach;
                  setForm(rest);
                  setShowForm(true);
                }}
                className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(ach)}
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
        title="Delete Achievement"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

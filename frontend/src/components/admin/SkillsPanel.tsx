import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import { SKILL_CATEGORIES, type Skill, type SkillPayload } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, btnSecondaryCls, inputCls, labelCls, ReorderButtons } from "./AdminShared";

const EMPTY_SKILL: SkillPayload = {
  name: "",
  category: SKILL_CATEGORIES[0],
  icon_name: "Code2",
  proficiency: null,
  show_proficiency: false,
  display_order: 0,
  is_published: true,
};

export const SkillsPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();

  const [items, setItems] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<SkillPayload>(EMPTY_SKILL);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listSkills());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load skills", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_SKILL, display_order: items.length + 1 });
    setShowForm(true);
  };

  const openEdit = (s: Skill) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      category: s.category,
      icon_name: s.icon_name || "Code2",
      proficiency: s.proficiency,
      show_proficiency: s.show_proficiency,
      display_order: s.display_order,
      is_published: s.is_published,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: SkillPayload = {
        ...form,
        proficiency: form.show_proficiency ? form.proficiency ?? 80 : form.proficiency,
      };
      if (editingId) {
        await adminApi.updateSkill(editingId, payload);
        showToast("Skill updated.", "success");
      } else {
        await adminApi.createSkill(payload);
        showToast("Skill created.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save skill", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteSkill(deleteTarget.id);
      showToast("Skill deleted.", "success");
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
      await adminApi.reorderSkills(payload);
      await reloadBundle();
      showToast("Order updated.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading skills..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Skills Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure technical & soft skills. Proficiency bars remain hidden unless explicitly enabled.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/skills?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" />
            Preview
          </a>
          <button type="button" onClick={openNew} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Skill
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-lg">
            {editingId ? "Edit Skill" : "New Skill"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Skill Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputCls}
              >
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Lucide Icon Name</label>
              <input
                type="text"
                value={form.icon_name || ""}
                onChange={(e) => setForm({ ...form, icon_name: e.target.value })}
                placeholder="e.g. Terminal, Database, Cpu"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_proficiency}
                onChange={(e) => setForm({ ...form, show_proficiency: e.target.checked })}
              />
              Display proficiency level
            </label>
            {form.show_proficiency && (
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={form.proficiency ?? 80}
                  onChange={(e) => setForm({ ...form, proficiency: Number(e.target.value) })}
                />
                <span className="text-xs font-mono">{form.proficiency ?? 80}%</span>
              </div>
            )}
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
              {saving ? "Saving..." : "Save Skill"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100/80 dark:bg-slate-900/70 text-xs uppercase font-mono text-slate-500">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Skill</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Proficiency</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {items.map((sk, idx) => (
                <tr key={sk.id} className="hover:bg-slate-100/40 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <ReorderButtons
                      index={idx}
                      total={items.length}
                      onMove={(dir) => void handleMove(idx, dir)}
                    />
                  </td>
                  <td className="px-4 py-3 font-semibold">{sk.name}</td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{sk.category}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {sk.show_proficiency && sk.proficiency !== null ? `${sk.proficiency}%` : "Hidden"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-mono ${
                        sk.is_published
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {sk.is_published ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(sk)}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-electric-400"
                      aria-label={`Edit ${sk.name}`}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(sk)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400"
                      aria-label={`Delete ${sk.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Skill"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

import React, { useEffect, useState } from "react";
import { Edit2, ExternalLink, Plus, Star, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { Project, ProjectPayload } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";
import {
  btnPrimaryCls,
  btnSecondaryCls,
  FileUploadButton,
  inputCls,
  labelCls,
  ReorderButtons,
  TagListInput,
} from "./AdminShared";

const EMPTY_PROJECT: ProjectPayload = {
  title: "",
  slug: "",
  short_description: "",
  full_description: "",
  technologies: [],
  category: "Full-Stack Web",
  thumbnail_url: null,
  gallery_images: [],
  github_url: null,
  live_demo_url: null,
  is_featured: false,
  is_published: true,
  display_order: 0,
};

export const ProjectsPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();

  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProjectPayload>(EMPTY_PROJECT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await adminApi.listProjects());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load projects", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_PROJECT, display_order: items.length + 1 });
    setShowForm(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      slug: p.slug,
      short_description: p.short_description,
      full_description: p.full_description,
      technologies: p.technologies,
      category: p.category,
      thumbnail_url: p.thumbnail_url,
      gallery_images: p.gallery_images,
      github_url: p.github_url,
      live_demo_url: p.live_demo_url,
      is_featured: p.is_featured,
      is_published: p.is_published,
      display_order: p.display_order,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, slug: form.slug?.trim() || null };
      if (editingId) {
        await adminApi.updateProject(editingId, payload);
        showToast("Project updated.", "success");
      } else {
        await adminApi.createProject(payload);
        showToast("Project created.", "success");
      }
      setShowForm(false);
      await load();
      await reloadBundle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save project", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteProject(deleteTarget.id);
      showToast("Project deleted.", "success");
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
      await adminApi.reorderProjects(payload);
      await reloadBundle();
      showToast("Project order saved.", "success");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState label="Loading projects..." />;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Projects Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add, edit, feature, reorder, or upload screenshots for portfolio projects.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/projects?preview=true" target="_blank" rel="noreferrer" className={btnSecondaryCls}>
            <ExternalLink className="w-4 h-4" />
            Preview
          </a>
          <button type="button" onClick={openNew} className={btnPrimaryCls}>
            <Plus className="w-4 h-4" />
            Add Project
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-lg">
            {editingId ? "Edit Project" : "New Project"}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <label className={labelCls}>Category *</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Full-Stack Web, AI & Machine Learning"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>URL Slug (optional)</label>
              <input
                type="text"
                value={form.slug || ""}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated-if-empty"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Short Description *</label>
            <textarea
              rows={2}
              required
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Full Description / Case Study *</label>
            <textarea
              rows={5}
              required
              value={form.full_description}
              onChange={(e) => setForm({ ...form, full_description: e.target.value })}
              className={inputCls}
            />
          </div>

          <TagListInput
            label="Technologies Used"
            values={form.technologies}
            onChange={(technologies) => setForm({ ...form, technologies })}
            placeholder="e.g. FastAPI, React.js, MySQL"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>GitHub Repository URL</label>
              <input
                type="url"
                value={form.github_url || ""}
                onChange={(e) => setForm({ ...form, github_url: e.target.value || null })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Live Demo URL</label>
              <input
                type="url"
                value={form.live_demo_url || ""}
                onChange={(e) => setForm({ ...form, live_demo_url: e.target.value || null })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Thumbnail & Gallery */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Project Thumbnail
              </p>
              {form.thumbnail_url && (
                <img
                  src={resolveMediaUrl(form.thumbnail_url) || ""}
                  alt="Thumbnail"
                  className="h-28 w-full object-cover rounded-lg"
                />
              )}
              <div className="flex gap-2">
                <FileUploadButton
                  category="projects"
                  label="Upload Thumbnail"
                  onUploaded={(res) => setForm({ ...form, thumbnail_url: res.url })}
                />
                {form.thumbnail_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, thumbnail_url: null })}
                    className="text-xs text-rose-400 px-2"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Screenshots Gallery ({form.gallery_images.length})
              </p>
              <FileUploadButton
                category="projects"
                label="Add Screenshot"
                onUploaded={(res) =>
                  setForm({ ...form, gallery_images: [...form.gallery_images, res.url] })
                }
              />
              {form.gallery_images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {form.gallery_images.map((g, i) => (
                    <div key={i} className="relative">
                      <img
                        src={resolveMediaUrl(g) || ""}
                        alt="Gallery"
                        className="w-16 h-12 object-cover rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            gallery_images: form.gallery_images.filter((_, idx) => idx !== i),
                          })
                        }
                        className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              Featured on Home Page
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              Published (Visible to Visitors)
            </label>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : "Save Project"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.map((proj, idx) => (
          <div
            key={proj.id}
            className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <ReorderButtons
                index={idx}
                total={items.length}
                onMove={(dir) => void handleMove(idx, dir)}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display font-bold text-base">{proj.title}</h3>
                  {proj.is_featured && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[11px] font-mono">
                      <Star className="w-3 h-3" /> Featured
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                      proj.is_published
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-rose-500/15 text-rose-400"
                    }`}
                  >
                    {proj.is_published ? "Published" : "Draft"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {proj.category} • {proj.technologies.join(", ")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <a
                href={`/projects/${proj.slug}?preview=true`}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400"
                title="Preview project"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => openEdit(proj)}
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-electric-400"
                aria-label={`Edit ${proj.title}`}
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(proj)}
                className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-400"
                aria-label={`Delete ${proj.title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete "${deleteTarget?.title}" permanently? Uploaded screenshots will also be removed.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

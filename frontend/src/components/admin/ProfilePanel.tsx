import React, { useEffect, useState } from "react";
import { Save, ExternalLink } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { ProfilePayload } from "../../types/portfolio";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, btnSecondaryCls, FileUploadButton, inputCls, labelCls, TagListInput } from "./AdminShared";

const EMPTY_PROFILE: ProfilePayload = {
  full_name: "",
  professional_title: "",
  animated_roles: [],
  short_intro: "",
  summary: "",
  location: "",
  career_interests: [],
  profile_image_url: null,
  github_url: null,
  linkedin_url: null,
  degree: "",
  college: "",
  education_duration: "",
  cgpa: "",
  open_to_work: true,
};

export const ProfilePanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();

  const [form, setForm] = useState<ProfilePayload>(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getProfile()
      .then((p) => {
        if (p) {
          const { id: _id, updated_at: _ua, ...rest } = p;
          setForm(rest);
        }
      })
      .catch((err) => showToast(err instanceof Error ? err.message : "Failed to load profile", "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateProfile(form);
      await reloadBundle();
      showToast("Profile updated and published live.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading profile..." />;

  const imgPreview = resolveMediaUrl(form.profile_image_url);

  return (
    <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-display font-bold">Profile Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controls your Hero section, About Me summary, and Education snapshot.
          </p>
        </div>
        <a
          href="/about?preview=true"
          target="_blank"
          rel="noreferrer"
          className={btnSecondaryCls}
        >
          <ExternalLink className="w-4 h-4" />
          Preview Public Page
        </a>
      </div>

      {/* Profile Image Upload */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-800 flex items-center justify-center shrink-0 border border-slate-700">
          {imgPreview ? (
            <img src={imgPreview} alt="Profile" className="w-full h-full object-cover" />
          ) : (
            <span className="font-display font-bold text-xl text-slate-300">MC</span>
          )}
        </div>
        <div className="space-y-2 flex-1">
          <p className="text-sm font-semibold">Profile Photo</p>
          <div className="flex flex-wrap gap-2">
            <FileUploadButton
              category="profile"
              label="Upload Photo"
              onUploaded={(res) => setForm((f) => ({ ...f, profile_image_url: res.url }))}
            />
            {form.profile_image_url && (
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, profile_image_url: null }))}
                className="px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10"
              >
                Remove Photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Full Name *</label>
          <input
            type="text"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Location *</label>
          <input
            type="text"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Professional Title *</label>
        <input
          type="text"
          required
          value={form.professional_title}
          onChange={(e) => setForm({ ...form, professional_title: e.target.value })}
          className={inputCls}
        />
      </div>

      <TagListInput
        label="Animated Hero Roles"
        values={form.animated_roles}
        onChange={(animated_roles) => setForm({ ...form, animated_roles })}
        placeholder="e.g. Full-Stack Web Developer"
      />

      <div>
        <label className={labelCls}>Short Hero Introduction *</label>
        <textarea
          rows={2}
          required
          value={form.short_intro}
          onChange={(e) => setForm({ ...form, short_intro: e.target.value })}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Detailed Professional Summary *</label>
        <textarea
          rows={4}
          required
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          className={inputCls}
        />
      </div>

      <TagListInput
        label="Career Interests"
        values={form.career_interests}
        onChange={(career_interests) => setForm({ ...form, career_interests })}
        placeholder="Add career interest"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>GitHub URL</label>
          <input
            type="url"
            value={form.github_url || ""}
            onChange={(e) => setForm({ ...form, github_url: e.target.value || null })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>LinkedIn URL</label>
          <input
            type="url"
            value={form.linkedin_url || ""}
            onChange={(e) => setForm({ ...form, linkedin_url: e.target.value || null })}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Degree *</label>
          <input
            type="text"
            required
            value={form.degree}
            onChange={(e) => setForm({ ...form, degree: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>College *</label>
          <input
            type="text"
            required
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Education Duration *</label>
          <input
            type="text"
            required
            value={form.education_duration}
            onChange={(e) => setForm({ ...form, education_duration: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>CGPA *</label>
          <input
            type="text"
            required
            value={form.cgpa}
            onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2.5 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={form.open_to_work}
          onChange={(e) => setForm({ ...form, open_to_work: e.target.checked })}
          className="rounded border-slate-600 text-electric-500"
        />
        Display &quot;Available for Software Developer Roles&quot; badge on Home Hero
      </label>

      <div className="pt-2">
        <button type="submit" disabled={saving} className={btnPrimaryCls}>
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </form>
  );
};

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { resolveMediaUrl } from "../../api/client";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { WebsiteSettingsPayload } from "../../types/portfolio";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, FileUploadButton, inputCls, labelCls } from "./AdminShared";

export const SettingsPanel: React.FC<{ mode: "theme" | "seo" }> = ({ mode }) => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<WebsiteSettingsPayload>({
    site_title: "Muthupandi C | Software Developer Portfolio",
    seo_title: "Muthupandi C – Full-Stack Developer",
    seo_description: "",
    seo_keywords: "",
    og_image_url: null,
    theme_mode: "dark",
    accent_color: "electric",
    show_particles: true,
    show_custom_cursor: true,
    email_notifications_enabled: false,
    smtp_host: "smtp.gmail.com",
    smtp_port: 587,
    smtp_user: "",
    smtp_from: "",
  });

  useEffect(() => {
    adminApi
      .getSettings()
      .then((s) => {
        if (s) {
          const { id: _id, updated_at: _ua, ...rest } = s;
          setForm(rest);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateSettings(form);
      await reloadBundle();
      showToast(`${mode === "theme" ? "Theme" : "SEO"} settings updated.`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading settings..." />;

  return (
    <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold">
          {mode === "theme" ? "Website Theme & Notification Settings" : "SEO & Open Graph Settings"}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {mode === "theme"
            ? "Customize default color theme, accent palette, motion effects, and contact email notifications."
            : "Configure dynamic page titles, meta descriptions, keywords, and social sharing preview image."}
        </p>
      </div>

      {mode === "theme" ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Default Theme Mode</label>
              <select
                value={form.theme_mode}
                onChange={(e) =>
                  setForm({ ...form, theme_mode: e.target.value as "dark" | "light" | "system" })
                }
                className={inputCls}
              >
                <option value="dark">Dark (Default Futuristic)</option>
                <option value="light">Light</option>
                <option value="system">Follow System</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Accent Palette</label>
              <select
                value={form.accent_color}
                onChange={(e) =>
                  setForm({
                    ...form,
                    accent_color: e.target.value as "electric" | "purple" | "cyan",
                  })
                }
                className={inputCls}
              >
                <option value="electric">Electric Blue & Purple</option>
                <option value="purple">Aurora Purple & Pink</option>
                <option value="cyan">Cyber Cyan & Blue</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_particles}
                onChange={(e) => setForm({ ...form, show_particles: e.target.checked })}
              />
              Show animated background particles
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.show_custom_cursor}
                onChange={(e) => setForm({ ...form, show_custom_cursor: e.target.checked })}
              />
              Enable desktop custom cursor glow
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.email_notifications_enabled}
                onChange={(e) =>
                  setForm({ ...form, email_notifications_enabled: e.target.checked })
                }
              />
              Enable Contact Form Email Notifications (SMTP Password configured in backend .env)
            </label>

            {form.email_notifications_enabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>SMTP Host</label>
                  <input
                    type="text"
                    value={form.smtp_host || ""}
                    onChange={(e) => setForm({ ...form, smtp_host: e.target.value || null })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>SMTP Port</label>
                  <input
                    type="number"
                    value={form.smtp_port || 587}
                    onChange={(e) => setForm({ ...form, smtp_port: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>SMTP Username</label>
                  <input
                    type="text"
                    value={form.smtp_user || ""}
                    onChange={(e) => setForm({ ...form, smtp_user: e.target.value || null })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>From Address</label>
                  <input
                    type="email"
                    value={form.smtp_from || ""}
                    onChange={(e) => setForm({ ...form, smtp_from: e.target.value || null })}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Site Title *</label>
            <input
              type="text"
              required
              value={form.site_title}
              onChange={(e) => setForm({ ...form, site_title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>SEO Meta Title *</label>
            <input
              type="text"
              required
              value={form.seo_title}
              onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>SEO Meta Description *</label>
            <textarea
              rows={3}
              required
              value={form.seo_description}
              onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>SEO Keywords (comma-separated) *</label>
            <textarea
              rows={2}
              required
              value={form.seo_keywords}
              onChange={(e) => setForm({ ...form, seo_keywords: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Open Graph (Social Share) Image
            </p>
            {form.og_image_url && (
              <img
                src={resolveMediaUrl(form.og_image_url) || ""}
                alt="OG Preview"
                className="h-32 rounded-lg object-cover"
              />
            )}
            <FileUploadButton
              category="seo"
              label="Upload OG Image"
              onUploaded={(res) => setForm({ ...form, og_image_url: res.url })}
            />
          </div>
        </div>
      )}

      <button type="submit" disabled={saving} className={btnPrimaryCls}>
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </form>
  );
};

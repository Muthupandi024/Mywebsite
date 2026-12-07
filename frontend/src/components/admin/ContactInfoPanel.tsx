import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import type { ContactInfoPayload } from "../../types/portfolio";
import { LoadingState } from "../common/LoadingState";
import { btnPrimaryCls, inputCls, labelCls } from "./AdminShared";

export const ContactInfoPanel: React.FC = () => {
  const { showToast } = useToast();
  const { reloadBundle } = useSettings();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ContactInfoPayload>({
    email: "",
    phone: "",
    location: "",
    linkedin_url: null,
    github_url: null,
    availability_text: null,
  });

  useEffect(() => {
    adminApi
      .getContactInfo()
      .then((data) => {
        if (data) {
          const { id: _id, updated_at: _ua, ...rest } = data;
          setForm(rest);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.updateContactInfo(form);
      await reloadBundle();
      showToast("Contact information updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update contact info", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading contact info..." />;

  return (
    <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
      <div>
        <h2 className="text-xl font-display font-bold">Contact Information</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Updates your public Contact page and Footer links.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Email *</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Phone *</label>
          <input
            type="text"
            required
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
        <div>
          <label className={labelCls}>Availability Banner Text</label>
          <input
            type="text"
            value={form.availability_text || ""}
            onChange={(e) => setForm({ ...form, availability_text: e.target.value || null })}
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
        <div>
          <label className={labelCls}>GitHub URL</label>
          <input
            type="url"
            value={form.github_url || ""}
            onChange={(e) => setForm({ ...form, github_url: e.target.value || null })}
            className={inputCls}
          />
        </div>
      </div>

      <button type="submit" disabled={saving} className={btnPrimaryCls}>
        <Save className="w-4 h-4" />
        {saving ? "Saving..." : "Save Contact Info"}
      </button>
    </form>
  );
};

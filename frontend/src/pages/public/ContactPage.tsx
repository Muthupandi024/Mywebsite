import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Github, Linkedin, Mail, MapPin, Phone, Send } from "lucide-react";
import { getLatestContactLinks } from "../../api/client";
import { publicApi } from "../../api/publicApi";
import { useSettings } from "../../context/SettingsContext";
import { useToast } from "../../context/ToastContext";
import { SectionHeader } from "../../components/portfolio/SectionHeader";

export const ContactPage: React.FC = () => {
  const { bundle } = useSettings();
  const { showToast } = useToast();
  const mountTimeRef = useRef<number>(Date.now());

  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website_honeypot: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const contact = bundle?.contact_info;
  const { githubUrl, linkedinUrl, location } = getLatestContactLinks(bundle?.profile, contact);

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Please enter your name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      e.email = "Please enter a valid email address.";
    if (form.subject.trim().length < 3) e.subject = "Subject must be at least 3 characters.";
    if (form.message.trim().length < 10) e.message = "Message must be at least 10 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await publicApi.submitContact({
        ...form,
        form_elapsed_ms: Date.now() - mountTimeRef.current,
      });
      setSubmitted(true);
      setForm({ name: "", email: "", subject: "", message: "", website_honeypot: "" });
      showToast("Message sent successfully! I will get back to you soon.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to send message.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <SectionHeader
        eyebrow="Get In Touch"
        title="Contact Me"
        subtitle={
          contact?.availability_text ||
          "Open to Software Developer roles, internships, and collaborative engineering projects."
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* CONTACT DETAILS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-display font-bold">Direct Contact</h2>

            <a
              href={`mailto:${contact?.email || "cmuthupandi302@gmail.com"}`}
              className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 hover:border-electric-500/40 border border-transparent transition-all"
            >
              <div className="p-2.5 rounded-xl bg-electric-500/15 text-electric-500">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 dark:text-slate-400">Email</p>
                <p className="font-medium text-sm truncate">
                  {contact?.email || "cmuthupandi302@gmail.com"}
                </p>
              </div>
            </a>

            <a
              href={`tel:${(contact?.phone || "+91 8015899931").replace(/\s+/g, "")}`}
              className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 hover:border-electric-500/40 border border-transparent transition-all"
            >
              <div className="p-2.5 rounded-xl bg-cyber-500/15 text-cyber-500">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Phone</p>
                <p className="font-medium text-sm">{contact?.phone || "+91 8015899931"}</p>
              </div>
            </a>

            <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/60">
              <div className="p-2.5 rounded-xl bg-aurora-500/15 text-aurora-400">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Location</p>
                <p className="font-medium text-sm">
                  {location || "Sivakasi, Tamil Nadu, India"}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl glass-card text-sm font-medium hover:border-electric-500/50"
                >
                  <Github className="w-4 h-4" />
                  GitHub
                </a>
              )}
              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl glass-card text-sm font-medium hover:border-electric-500/50"
                >
                  <Linkedin className="w-4 h-4" />
                  LinkedIn
                </a>
              )}
            </div>
          </div>
        </div>

        {/* CONTACT FORM */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 glass-card rounded-2xl p-6 sm:p-8"
        >
          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h2 className="text-2xl font-display font-bold">Message Received!</h2>
              <p className="text-slate-600 dark:text-slate-300 max-w-md mx-auto text-sm">
                Thank you for reaching out. Your inquiry has been securely saved and I will respond promptly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 rounded-xl accent-gradient-bg text-white text-sm font-semibold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Hidden spam honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_honeypot">Website</label>
                <input
                  id="website_honeypot"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website_honeypot}
                  onChange={(e) => setForm({ ...form, website_honeypot: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="contact-name">
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Recruiter / Hiring Manager"
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                  {errors.name && <p className="text-xs text-rose-400 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="contact-email">
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@company.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                  />
                  {errors.email && <p className="text-xs text-rose-400 mt-1">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="contact-subject">
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Software Developer Opportunity / Project Inquiry"
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
                {errors.subject && <p className="text-xs text-rose-400 mt-1">{errors.subject}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" htmlFor="contact-message">
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell me about the role, team, or project..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500"
                />
                {errors.message && <p className="text-xs text-rose-400 mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl accent-gradient-bg text-white font-semibold text-sm shadow-glow hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};

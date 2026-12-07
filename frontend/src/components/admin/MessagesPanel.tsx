import React, { useEffect, useState } from "react";
import { Archive, Mail, MailOpen, Trash2 } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useToast } from "../../context/ToastContext";
import type { ContactMessage } from "../../types/portfolio";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { LoadingState } from "../common/LoadingState";

export const MessagesPanel: React.FC = () => {
  const { showToast } = useToast();
  const [filterBy, setFilterBy] = useState<"all" | "unread" | "archived">("all");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);

  const load = async (f = filterBy) => {
    setLoading(true);
    try {
      setMessages(await adminApi.listMessages(f));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load messages", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(filterBy);
  }, [filterBy]);

  const toggleRead = async (m: ContactMessage) => {
    try {
      await adminApi.patchMessage(m.id, { is_read: !m.is_read });
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const toggleArchive = async (m: ContactMessage) => {
    try {
      await adminApi.patchMessage(m.id, { is_archived: !m.is_archived });
      showToast(m.is_archived ? "Unarchived message." : "Archived message.", "success");
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteMessage(deleteTarget.id);
      showToast("Message deleted.", "success");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold">Contact Messages</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Messages submitted via your public portfolio contact form.
          </p>
        </div>
        <div className="flex gap-2">
          {(["all", "unread", "archived"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilterBy(f)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                filterBy === f
                  ? "accent-gradient-bg text-white"
                  : "border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-300"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading inbox..." />
      ) : messages.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-sm text-slate-400">
          No messages in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`glass-card rounded-2xl p-5 space-y-3 border-l-4 ${
                m.is_read ? "border-l-slate-700" : "border-l-electric-500"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-base">{m.subject}</h3>
                    {!m.is_read && (
                      <span className="px-2 py-0.5 rounded bg-electric-500/20 text-electric-400 text-[10px] font-mono">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    From <span className="font-semibold text-slate-300">{m.name}</span> ({m.email}) •{" "}
                    {new Date(m.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void toggleRead(m)}
                    title={m.is_read ? "Mark unread" : "Mark read"}
                    className="p-2 rounded-lg hover:bg-slate-800 text-electric-400"
                  >
                    {m.is_read ? <Mail className="w-4 h-4" /> : <MailOpen className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleArchive(m)}
                    title={m.is_archived ? "Unarchive" : "Archive"}
                    className="p-2 rounded-lg hover:bg-slate-800 text-amber-400"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    title="Delete message"
                    className="p-2 rounded-lg hover:bg-rose-500/15 text-rose-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                {m.message}
              </p>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Message"
        message={`Delete message from "${deleteTarget?.name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

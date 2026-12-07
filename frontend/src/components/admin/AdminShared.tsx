import React, { useState } from "react";
import { ArrowDown, ArrowUp, Upload, X } from "lucide-react";
import { adminApi } from "../../api/adminApi";
import { useToast } from "../../context/ToastContext";

export const inputCls =
  "w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-electric-500";

export const labelCls =
  "block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5";

export const btnPrimaryCls =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl accent-gradient-bg text-white font-semibold text-sm shadow-glow hover:opacity-95 disabled:opacity-60 transition-opacity";

export const btnSecondaryCls =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors";

export const TagListInput: React.FC<{
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}> = ({ label, values, onChange, placeholder = "Type and press Enter" }) => {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setDraft("");
  };

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className={inputCls}
        />
        <button type="button" onClick={addItem} className={btnSecondaryCls}>
          Add
        </button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-electric-500/15 text-electric-400 text-xs font-mono"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== item))}
                aria-label={`Remove ${item}`}
                className="hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const FileUploadButton: React.FC<{
  category: string;
  allowPdf?: boolean;
  accept?: string;
  label?: string;
  onUploaded: (res: { url: string; file_type: "image" | "pdf"; original_filename: string }) => void;
}> = ({ category, allowPdf = false, accept = "image/*", label = "Upload File", onUploaded }) => {
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadFile(file, category, allowPdf);
      onUploaded(res);
      showToast(`Uploaded ${res.original_filename}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <label className={`${btnSecondaryCls} cursor-pointer`}>
      <Upload className="w-4 h-4" />
      <span>{uploading ? "Uploading..." : label}</span>
      <input type="file" accept={accept} onChange={handleFile} className="hidden" disabled={uploading} />
    </label>
  );
};

export const ReorderButtons: React.FC<{
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
}> = ({ index, total, onMove }) => (
  <div className="inline-flex items-center gap-1">
    <button
      type="button"
      disabled={index === 0}
      onClick={() => onMove(-1)}
      aria-label="Move up"
      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <ArrowUp className="w-3.5 h-3.5" />
    </button>
    <button
      type="button"
      disabled={index >= total - 1}
      onClick={() => onMove(1)}
      aria-label="Move down"
      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <ArrowDown className="w-3.5 h-3.5" />
    </button>
  </div>
);

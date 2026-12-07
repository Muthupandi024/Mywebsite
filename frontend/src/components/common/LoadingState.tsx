import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export const LoadingState: React.FC<{ label?: string }> = ({ label = "Loading content..." }) => (
  <div className="flex flex-col items-center justify-center py-24 gap-4">
    <div className="relative w-12 h-12">
      <div className="absolute inset-0 rounded-full border-2 border-electric-500/20" />
      <div className="absolute inset-0 rounded-full border-2 border-t-electric-500 border-r-aurora-500 animate-spin" />
    </div>
    <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{label}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div className="max-w-lg mx-auto my-16 p-6 rounded-2xl glass-card text-center">
    <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
    <h3 className="text-lg font-display font-semibold mb-1">Unable to load data</h3>
    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{message}</p>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-electric-600 hover:bg-electric-500 text-white text-sm font-medium transition-colors"
      >
        <RefreshCw className="w-4 h-4" />
        Retry
      </button>
    )}
  </div>
);

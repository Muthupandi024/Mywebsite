import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";

export const NotFoundPage: React.FC = () => (
  <div className="min-h-[70vh] flex items-center justify-center px-4">
    <div className="glass-card rounded-3xl p-10 max-w-md w-full text-center space-y-5">
      <div className="w-16 h-16 mx-auto rounded-2xl accent-gradient-bg flex items-center justify-center text-white shadow-glow">
        <Compass className="w-8 h-8" />
      </div>
      <div>
        <p className="text-sm font-mono text-electric-400">404 • PAGE NOT FOUND</p>
        <h1 className="text-3xl font-display font-bold mt-1">Lost in Space</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
          The page you are looking for does not exist or has been moved.
        </p>
      </div>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl accent-gradient-bg text-white text-sm font-semibold shadow-glow"
      >
        <ArrowLeft className="w-4 h-4" />
        Return Home
      </Link>
    </div>
  </div>
);

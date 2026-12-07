import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { publicApi } from "../api/publicApi";
import { resolveMediaUrl } from "../api/client";
import type { PublicBundle } from "../types/portfolio";
import { useAuth } from "./AuthContext";

interface SettingsContextValue {
  bundle: PublicBundle | null;
  loadingBundle: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  previewMode: boolean;
  setPreviewMode: (val: boolean) => void;
  reloadBundle: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue>({
  bundle: null,
  loadingBundle: true,
  theme: "dark",
  toggleTheme: () => {},
  previewMode: false,
  setPreviewMode: () => {},
  reloadBundle: async () => {},
});

export const useSettings = () => useContext(SettingsContext);

function upsertMeta(attrName: "name" | "property", key: string, content: string) {
  let el = document.querySelector(`meta[${attrName}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authenticated } = useAuth();
  const [bundle, setBundle] = useState<PublicBundle | null>(null);
  const [loadingBundle, setLoadingBundle] = useState(true);
  const [previewMode, setPreviewMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("preview") === "true";
  });

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("portfolio_theme");
    if (saved === "light" || saved === "dark") return saved;
    return "dark";
  });

  const effectivePreview = authenticated && previewMode;

  const reloadBundle = useCallback(async () => {
    try {
      const data = await publicApi.getBundle(effectivePreview);
      setBundle(data);
      if (!localStorage.getItem("portfolio_theme") && data.settings) {
        if (data.settings.theme_mode === "light" || data.settings.theme_mode === "dark") {
          setTheme(data.settings.theme_mode);
        } else if (window.matchMedia("(prefers-color-scheme: light)").matches) {
          setTheme("light");
        }
      }
    } catch {
      // keep existing bundle if transient error
    } finally {
      setLoadingBundle(false);
    }
  }, [effectivePreview]);

  useEffect(() => {
    void reloadBundle();
  }, [reloadBundle]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("portfolio_theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!bundle?.settings) return;
    const s = bundle.settings;
    document.documentElement.setAttribute("data-accent", s.accent_color || "electric");
    document.title = s.seo_title || s.site_title;
    upsertMeta("name", "description", s.seo_description);
    upsertMeta("name", "keywords", s.seo_keywords);
    upsertMeta("property", "og:title", s.seo_title || s.site_title);
    upsertMeta("property", "og:description", s.seo_description);
    if (s.og_image_url) {
      upsertMeta("property", "og:image", resolveMediaUrl(s.og_image_url) || s.og_image_url);
    }
  }, [bundle]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        bundle,
        loadingBundle,
        theme,
        toggleTheme,
        previewMode: effectivePreview,
        setPreviewMode,
        reloadBundle,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

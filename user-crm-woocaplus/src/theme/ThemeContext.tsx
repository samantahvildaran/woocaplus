"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ThemeName, ResolvedTheme } from "./theme";
import { THEME_STORAGE_KEY, resolveTheme, themes } from "./theme";

type ThemeContextValue = {
  themeName: ThemeName;
  resolvedTheme: ResolvedTheme;
  theme: (typeof themes)["light"];
  setTheme: (t: ThemeName) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDom(resolved: ResolvedTheme) {
  const th = themes[resolved];
  const root = document.documentElement;

  root.setAttribute("data-theme", resolved);
  root.classList.toggle("dark", resolved === "dark");

  root.style.setProperty("--p-brand-700", th.colors.brand700);
  root.style.setProperty("--p-brand-800", th.colors.brand800);
  root.style.setProperty("--p-brand-900", th.colors.brand900);

  root.style.setProperty("--p-gold-500", th.colors.gold500);
  root.style.setProperty("--p-gold-600", th.colors.gold600);
  root.style.setProperty("--p-accent-500", th.colors.accent500);

  root.style.setProperty("--p-on-gold", th.colors.onGold);
  root.style.setProperty("--p-tooltip-bg", th.colors.tooltipBg);
  root.style.setProperty("--p-overlay-bg", th.colors.overlayBg);

  root.style.setProperty("--p-success", th.colors.success);
  root.style.setProperty("--p-info", th.colors.info);
  root.style.setProperty("--p-warn", th.colors.warn);
  root.style.setProperty("--p-danger", th.colors.danger);

  root.style.setProperty("--token-bg-page", th.semantic.bgPage);
  root.style.setProperty("--token-bg-panel", th.semantic.bgPanel);
  root.style.setProperty("--token-bg-panel-hard", th.semantic.bgPanelHard);
  root.style.setProperty("--token-bg-panel-alt", th.semantic.bgPanelAlt);
  root.style.setProperty("--token-bg-header-alt", th.semantic.bgHeaderAlt);

  root.style.setProperty("--token-text-primary", th.semantic.textPrimary);
  root.style.setProperty("--token-text-secondary", th.semantic.textSecondary);
  root.style.setProperty("--token-text-muted", th.semantic.textMuted);
  root.style.setProperty("--token-text-subtle", th.semantic.textSubtle);
  root.style.setProperty("--token-text-inverse", th.semantic.textInverse);

  root.style.setProperty("--token-border-base", th.semantic.borderBase);
  root.style.setProperty("--token-border-panel", th.semantic.borderPanel);
  root.style.setProperty("--token-border-row", th.semantic.borderRow);

  root.style.setProperty("--token-brand", th.semantic.brand);
  root.style.setProperty("--token-gold", th.semantic.gold);
  root.style.setProperty("--token-accent", th.semantic.accent);

  root.style.setProperty("--token-bg-brand-soft", th.semantic.bgBrandSoft);
  root.style.setProperty("--token-bg-gold-soft", th.semantic.bgGoldSoft);

  root.style.setProperty("--token-shadow-brand", th.semantic.shadowBrand);
  root.style.setProperty("--token-shadow-gold", th.semantic.shadowGold);
  root.style.setProperty("--token-shadow-danger", th.semantic.shadowDanger);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeName, setThemeName] = useState<ThemeName>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const readStored = () =>
      ((localStorage.getItem(THEME_STORAGE_KEY) as ThemeName | null) ??
        "system") as ThemeName;

    const applyFrom = (t: ThemeName) => {
      const r = resolveTheme(t);
      setThemeName(t);
      setResolvedTheme(r);
      applyThemeToDom(r);
    };

    applyFrom(readStored());

    const onOsChange = () => {
      const current = readStored();
      if (current !== "system") return;
      const r: ResolvedTheme = mq.matches ? "dark" : "light";
      setResolvedTheme(r);
      applyThemeToDom(r);
    };

    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onOsChange);
      return () => mq.removeEventListener("change", onOsChange);
    }

    if (typeof (mq as any).addListener === "function") {
      (mq as any).addListener(onOsChange);
      return () => (mq as any).removeListener(onOsChange);
    }
  }, []);

  const setTheme = (t: ThemeName) => {
    localStorage.setItem(THEME_STORAGE_KEY, t);
    setThemeName(t);

    const r = resolveTheme(t);
    setResolvedTheme(r);
    applyThemeToDom(r);
  };

  const toggleTheme = () => {
    const next: ThemeName = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
  };

  const value = useMemo(
    () => ({
      themeName,
      resolvedTheme,
      theme: themes[resolvedTheme],
      setTheme,
      toggleTheme,
    }),
    [themeName, resolvedTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

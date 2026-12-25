// src/theme/theme.ts
export type ThemeName = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

export type ThemeColors = {
  brand900: string;
  brand800: string;
  brand700: string;

  gold600: string;
  gold500: string;

  accent500: string;
  onGold: string;
  tooltipBg: string;
  overlayBg: string;

  white: string;
  black: string;
  gray50: string;
  gray100: string;
  gray200: string;
  gray300: string;
  gray400: string;
  gray500: string;
  gray600: string;
  gray700: string;
  gray800: string;
  gray900: string;
  gray950: string;

  success: string;
  info: string;
  warn: string;
  danger: string;
};

export type ThemeSemantic = {
  bgPage: string;
  bgPanel: string;
  bgPanelHard: string;
  bgPanelAlt: string;
  bgHeaderAlt: string;

  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textSubtle: string;
  textInverse: string;

  borderBase: string;
  borderPanel: string;
  borderRow: string;

  brand: string;
  gold: string;
  accent: string;

  bgBrandSoft: string;
  bgGoldSoft: string;

  shadowBrand: string;
  shadowGold: string;
  shadowDanger: string;

  success: string;
  info: string;
  warn: string;
  danger: string;
};


export type Theme = {
  name: ResolvedTheme;
  colors: ThemeColors;
  semantic: ThemeSemantic;
};

export const resolveTheme = (t: ThemeName): ResolvedTheme => {
  if (t !== "system") return t;
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

export const baseColors: ThemeColors = {
  onGold: "#1b4030",
  tooltipBg: "#111827",
  overlayBg: "rgba(0,0,0,0.60)",
  brand900: "#1b4030",
  brand800: "#24543e",
  brand700: "#2c6247",

  gold600: "#d4c45e",
  gold500: "#e3d46f",

  accent500: "#fdb913",

  white: "#ffffff",
  black: "#000000",
  gray50: "#f9fafb",
  gray100: "#f3f4f6",
  gray200: "#e5e7eb",
  gray300: "#d1d5db",
  gray400: "#9ca3af",
  gray500: "#6b7280",
  gray600: "#4b5563",
  gray700: "#374151",
  gray800: "#1f2937",
  gray900: "#111827",
  gray950: "#0a0a0a",

  success: "#10b981",
  info: "#3b82f6",
  warn: "#f59e0b",
  danger: "#ef4444",
};

export const themes: Record<ResolvedTheme, Theme> = {
  light: {
    name: "light",
    colors: baseColors,
    semantic: {
      bgPage: "#fdfdfd",
      bgPanel: "rgba(255,255,255,0.98)",
      bgPanelHard: "rgba(255,255,255,0.95)",
      bgPanelAlt: baseColors.white,
      bgHeaderAlt: baseColors.gray50,

      textPrimary: baseColors.gray900,
      textSecondary: baseColors.gray600,
      textMuted: baseColors.gray500,
      textSubtle: baseColors.gray400,
      textInverse: baseColors.white,

      borderBase: baseColors.gray200,
      borderPanel: baseColors.gray100,
      borderRow: baseColors.gray100,

      brand: baseColors.brand800,
      gold: baseColors.gold500,
      accent: baseColors.accent500,

      bgBrandSoft: "rgba(36,84,62,0.10)",
      bgGoldSoft: "rgba(227,212,111,0.12)",

      shadowBrand: "0 12px 30px -18px rgba(36,84,62,0.35)",
      shadowGold: "0 12px 30px -18px rgba(227,212,111,0.35)",
      shadowDanger: "0 12px 30px -18px rgba(239,68,68,0.35)",

      success: baseColors.success,
      info: baseColors.info,
      warn: baseColors.warn,
      danger: baseColors.danger,
    },
  },

  dark: {
    name: "dark",
    colors: baseColors,
    semantic: {
      bgPage: "#0f1412",
      bgPanel: "rgba(24,36,31,0.98)",
      bgPanelHard: "rgba(24,36,31,0.95)",
      bgPanelAlt: "#0f1412",
      bgHeaderAlt: "#18241f",

      textPrimary: baseColors.white,
      textSecondary: baseColors.gray300,
      textMuted: baseColors.gray500,
      textSubtle: baseColors.gray400,
      textInverse: baseColors.white,

      borderBase: "rgba(36,84,62,0.30)",
      borderPanel: "rgba(36,84,62,0.30)",
      borderRow: "rgba(36,84,62,0.20)",

      brand: baseColors.gold500,
      gold: baseColors.gold500,
      accent: baseColors.accent500,

      bgBrandSoft: "rgba(36,84,62,0.12)",
      bgGoldSoft: "rgba(227,212,111,0.12)",

      shadowBrand: "0 12px 30px -18px rgba(36,84,62,0.30)",
      shadowGold: "0 12px 30px -18px rgba(227,212,111,0.22)",
      shadowDanger: "0 12px 30px -18px rgba(239,68,68,0.25)",
      success: baseColors.success,
      info: baseColors.info,
      warn: baseColors.warn,
      danger: baseColors.danger, 
    },
  },
};


export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

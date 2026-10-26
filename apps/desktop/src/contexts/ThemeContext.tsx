import { createContext, useContext, useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import {
  isThemeId,
  REQUIRED_THEME_TOKENS,
  THEME_IDS,
  THEME_METADATA,
  THEME_TOKENS,
  type ThemeId,
} from "../domain/theme";
import { applyIndToZf } from "../domain/indToZf";

const THEME_STORAGE_KEY = "zf-theme";
const FONT_SCALE_KEY = "zf-font-scale";
const FONT_SCALE_MIN = 0.8;
const FONT_SCALE_MAX = 1.6;
const FONT_SCALE_STEP = 0.1;

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  themes: readonly ThemeId[];
  fontScale: number;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return "forge";
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  // Migrate old theme IDs to new ones
  const migrated = migrateOldThemeId(stored);
  return isThemeId(migrated) ? migrated : "forge";
}

function migrateOldThemeId(id: string | null): string | null {
  if (!id) return null;
  const map: Record<string, string> = {
    core: "forge",
    arctic: "aurora",
    graphite: "alloy",
    light: "precision",
  };
  return map[id] ?? id;
}

function applyTheme(theme: ThemeId): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === "precision" ? "light" : "dark";

  const tokens = THEME_TOKENS[theme];
  for (const token of REQUIRED_THEME_TOKENS) {
    root.style.setProperty(token, tokens[token]);
  }

  // Bridge --ind-* (industrial.css) tokens to the active theme so every
  // component that uses --ind-* responds to theme changes.  Without this,
  // industrial.css stays locked to the "core" dark palette regardless of
  // the user's selection.
  const ind: Record<string, string> = {
    "--ind-surface-0": tokens["--zf-surface-app"],
    "--ind-surface-1": tokens["--zf-surface-panel"],
    "--ind-surface-2": tokens["--zf-surface-panel"],
    "--ind-surface-3": tokens["--zf-surface-panel-raised"],
    "--ind-surface-4": tokens["--zf-hover"],
    "--ind-surface-inset": tokens["--zf-surface-panel-sunken"],
    "--ind-line-subtle": tokens["--zf-border-subtle"],
    "--ind-line": tokens["--zf-border-default"],
    "--ind-line-strong": tokens["--zf-border-strong"],
    "--ind-text-1": tokens["--zf-text-primary"],
    "--ind-text-2": tokens["--zf-text-secondary"],
    "--ind-text-3": tokens["--zf-text-muted"],
    "--ind-text-faint": tokens["--zf-text-disabled"],
    "--ind-accent": tokens["--zf-accent"],
    "--ind-accent-strong": tokens["--zf-accent-hover"],
    "--ind-accent-dim": tokens["--zf-accent-active"],
    "--ind-ok": tokens["--zf-status-success"],
    "--ind-warn": tokens["--zf-status-warning"],
    "--ind-err": tokens["--zf-status-error"],
    "--ind-info": tokens["--zf-status-info"],
    /* Glass (Zinc+teal glass system) */
    "--ind-glass-bg": tokens["--zf-glass-bg"],
    "--ind-glass-border": tokens["--zf-glass-border"],
    "--ind-glass-blur": tokens["--zf-glass-blur"],
    /* Glow */
    "--ind-glow-accent": tokens["--zf-glow-accent"],
    "--ind-glow-accent-sm": tokens["--zf-glow-accent-sm"],
    "--ind-glow-accent-ring": tokens["--zf-glow-accent-ring"],
    /* Motion */
    "--ind-ease": tokens["--zf-ease"],
    "--ind-dur-fast": tokens["--zf-dur-fast"],
    "--ind-dur": tokens["--zf-dur"],
    "--ind-dur-slow": tokens["--zf-dur-slow"],
    /* Focus ring (box-shadow) */
    "--ind-focus-ring-shadow": tokens["--zf-focus-ring-shadow"],
  };
  for (const [prop, value] of Object.entries(ind)) {
    root.style.setProperty(prop, value);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);
  const [fontScale, setFontScale] = useState<number>(() => {
    if (typeof window === "undefined") return 1;
    const stored = window.localStorage.getItem(FONT_SCALE_KEY);
    const parsed = stored ? parseFloat(stored) : 1;
    return Number.isFinite(parsed) ? Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, parsed)) : 1;
  });

  useEffect(() => {
    applyTheme(theme);
    // Branding unification: the legacy --ind-* names become aliases of the
    // themed --zf-* tokens, so every theme restyles the WHOLE app. The
    // aliases re-install with each theme because applyTheme rewrites the
    // underlying --zf-* values, not the aliases.
    applyIndToZf(document.documentElement);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--font-scale", String(fontScale));
    window.localStorage.setItem(FONT_SCALE_KEY, String(fontScale));
  }, [fontScale]);

  // Keyboard zoom: Ctrl+Plus, Ctrl+Minus, Ctrl+0
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === "=" || e.key === "+") {
        e.preventDefault();
        setFontScale((s) => Math.min(FONT_SCALE_MAX, +(s + FONT_SCALE_STEP).toFixed(2)));
      } else if (e.key === "-") {
        e.preventDefault();
        setFontScale((s) => Math.max(FONT_SCALE_MIN, +(s - FONT_SCALE_STEP).toFixed(2)));
      } else if (e.key === "0") {
        e.preventDefault();
        setFontScale(1);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const zoomIn = useCallback(() => setFontScale((s) => Math.min(FONT_SCALE_MAX, +(s + FONT_SCALE_STEP).toFixed(2))), []);
  const zoomOut = useCallback(() => setFontScale((s) => Math.max(FONT_SCALE_MIN, +(s - FONT_SCALE_STEP).toFixed(2))), []);
  const resetZoom = useCallback(() => setFontScale(1), []);

  const value = useMemo(
    () => ({ theme, setTheme, themes: THEME_IDS, fontScale, zoomIn, zoomOut, resetZoom }),
    [theme, fontScale, zoomIn, zoomOut, resetZoom],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return value;
}

export { THEME_METADATA };

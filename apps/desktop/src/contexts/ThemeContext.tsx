import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  isThemeId,
  REQUIRED_THEME_TOKENS,
  THEME_IDS,
  THEME_METADATA,
  THEME_TOKENS,
  type ThemeId,
} from "../domain/theme";

const THEME_STORAGE_KEY = "zf-theme";

type ThemeContextValue = {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  themes: readonly ThemeId[];
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function readStoredTheme(): ThemeId {
  if (typeof window === "undefined") return "core";
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return isThemeId(stored) ? stored : "core";
}

function applyTheme(theme: ThemeId): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme === "light" ? "light" : "dark";

  for (const token of REQUIRED_THEME_TOKENS) {
    root.style.setProperty(token, THEME_TOKENS[theme][token]);
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const value = useMemo(
    () => ({ theme, setTheme, themes: THEME_IDS }),
    [theme],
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

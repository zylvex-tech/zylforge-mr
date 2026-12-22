/**
 * Live theme id.
 *
 * The active theme is written to `document.documentElement.dataset.theme` by an
 * inline script before React runs, so it is already correct at hydration. The
 * initial React state deliberately matches the server-rendered default and the
 * real value is adopted in an effect, which keeps hydration deterministic.
 * Consumers that must be flash-free should read `data-theme` from CSS instead.
 */
import { useEffect, useState } from "react";
import { DEFAULT_THEME_ID, isThemeId, type ThemeId } from "./themeRegistry";
import { atmosphereFor, type Atmosphere } from "./motionPolicy";

function currentTheme(): ThemeId {
  if (typeof document === "undefined") return DEFAULT_THEME_ID;
  const v = document.documentElement.dataset.theme;
  return isThemeId(v) ? v : DEFAULT_THEME_ID;
}

export function useThemeId(): ThemeId {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME_ID);

  useEffect(() => {
    setTheme(currentTheme());
    const observer = new MutationObserver(() => setTheme(currentTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  return theme;
}

export function useAtmosphere(): Atmosphere {
  return atmosphereFor(useThemeId());
}

import { useEffect, useState } from "react";

/**
 * True when motion must be reduced: either the OS preference
 * (`prefers-reduced-motion`) or the in-app setting, which SettingsScreen
 * mirrors onto `<html data-reduced-motion="true">` and localStorage.
 * Stays live: reacts to changes in either source.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    if (document.documentElement.dataset.reducedMotion === "true") return true;
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  });

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const sync = () => {
      const inApp = document.documentElement.dataset.reducedMotion === "true";
      setReduced(inApp || (media?.matches ?? false));
    };
    sync();
    media?.addEventListener?.("change", sync);
    // The in-app toggle flips the data attribute; observe it cheaply.
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduced-motion"] });
    return () => {
      media?.removeEventListener?.("change", sync);
      observer.disconnect();
    };
  }, []);

  return reduced;
}

// indToZf — the bridge from the legacy `--ind-*` token system to the themed
// `--zf-*` tokens (branding unification).
//
// industrial.css (3,000+ lines) consumes 33 `--ind-*` variables. The themes
// (theme.ts) inject 56 `--zf-*` variables at runtime — so until today, every
// `--ind-*` value was FROZEN no matter which theme the user picked, and the
// 6 themes restyled only part of the app.
//
// The mapping below defines each legacy name as an alias of its themed
// successor, injected once at document root before first paint consumers.
// Values with no themed equivalent (radii, fonts, type numerals) alias to
// fixed design-system constants that other CSS also references, keeping one
// source of truth per value.
//
// This is a MECHANICAL unification, not a redesign: no visual value changes
// under the default theme; under every OTHER theme the previously-frozen
// surfaces/text/accent/status now follow the theme, which is the point.

import { useEffect } from "react";

/** Legacy name → themed reference (or fixed design constant). */
export const IND_TO_ZF: Readonly<Record<string, string>> = {
  // Surfaces
  "--ind-surface-0": "var(--zf-surface-app)",
  "--ind-surface-1": "var(--zf-surface-app)",
  "--ind-surface-2": "var(--zf-surface-panel)",
  "--ind-surface-3": "var(--zf-surface-panel-raised)",
  "--ind-surface-4": "var(--zf-surface-panel-raised)",
  "--ind-surface-inset": "var(--zf-surface-panel-sunken)",
  // Lines
  "--ind-line-subtle": "var(--zf-border-subtle)",
  "--ind-line": "var(--zf-border-default)",
  "--ind-line-strong": "var(--zf-border-strong)",
  // Text
  "--ind-text-1": "var(--zf-text-primary)",
  "--ind-text-2": "var(--zf-text-secondary)",
  "--ind-text-3": "var(--zf-text-muted)",
  "--ind-text-faint": "var(--zf-text-disabled)",
  // Accents
  "--ind-accent": "var(--zf-accent)",
  "--ind-accent-strong": "var(--zf-accent-hover)",
  "--ind-accent-dim": "var(--zf-accent-muted)",
  "--ind-teal": "var(--zf-accent)",
  // Status
  "--ind-ok": "var(--zf-status-success)",
  "--ind-warn": "var(--zf-status-warning)",
  "--ind-err": "var(--zf-status-error)",
  "--ind-danger": "var(--zf-status-error)",
  "--ind-info": "var(--zf-status-info)",
  // Glass (themed)
  "--ind-glass-bg": "var(--zf-glass-bg)",
  "--ind-glass-border": "var(--zf-glass-border)",
  "--ind-glass-blur": "var(--zf-glass-blur)",
  // Glow
  "--ind-glow-accent": "var(--zf-glow-accent)",
  "--ind-glow-accent-sm": "var(--zf-glow-accent-sm)",
  "--ind-glow-accent-ring": "var(--zf-glow-accent-ring)",
  // Motion
  "--ind-ease": "var(--zf-ease)",
  "--ind-dur-fast": "var(--zf-dur-fast)",
  "--ind-dur": "var(--zf-dur)",
  "--ind-dur-slow": "var(--zf-dur-slow)",
  // Design-system constants (single source per value; not theme-varying)
  "--ind-radius": "var(--zf-radius, 4px)",
  "--ind-radius-md": "var(--zf-radius, 4px)",
  "--ind-radius-lg": "var(--zf-radius-lg, 8px)",
  "--ind-shadow-1": "var(--zf-shadow-overlay)",
  "--ind-shadow-2": "var(--zf-shadow-overlay)",
  "--ind-shadow-3": "var(--zf-shadow-overlay)",
  "--ind-mono": "var(--zf-font-mono, 'JetBrains Mono', 'Cascadia Mono', Consolas, ui-monospace, monospace)",
  "--ind-sans": "var(--zf-font-sans, 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif)",
  "--ind-tnum": "var(--zf-font-mono, 'SF Mono', 'Cascadia Mono', Consolas, ui-monospace, monospace)",
};

/** Install the aliases once at document root. Idempotent. */
export function applyIndToZf(root: HTMLElement): void {
  for (const [legacy, themed] of Object.entries(IND_TO_ZF)) {
    root.style.setProperty(legacy, themed);
  }
}

/** React hook: install before first paint of themed consumers. */
export function useIndToZf(): void {
  useEffect(() => {
    applyIndToZf(document.documentElement);
  }, []);
}

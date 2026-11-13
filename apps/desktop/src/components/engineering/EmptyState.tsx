/**
 * EmptyState — code-authored empty/zero-state panel (Master Prompt C, Step 3).
 * Small line-art illustration drawn inline (currentColor, inherits theme),
 * a title, and an optional hint. Used where the UI shows "nothing yet" —
 * first wired into Help search's no-results row.
 */

import type { ReactNode } from "react";
import "./EmptyState.css";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export type EmptyVariant = "no-results" | "none";

function Illustration({ variant }: { variant: EmptyVariant }) {
  if (variant === "no-results") {
    return (
      <svg width="72" height="44" viewBox="0 0 72 44" aria-hidden="true" focusable="false">
        <g {...S}>
          {/* two stacked help documents */}
          <rect x="6" y="6" width="26" height="34" rx="2" />
          <path d="M11 13h16M11 18h16M11 23h10" opacity="0.55" />
          <rect x="12" y="3" width="26" height="34" rx="2" />
          <path d="M17 10h16M17 15h16M17 20h10" opacity="0.55" />
          {/* magnifier finding nothing */}
          <circle cx="50" cy="20" r="9" />
          <path d="M56.6 26.6 64 34" />
        </g>
      </svg>
    );
  }
  return (
    <svg width="72" height="44" viewBox="0 0 72 44" aria-hidden="true" focusable="false">
      <g {...S}>
        <rect x="10" y="6" width="52" height="34" rx="2" />
        <path d="M10 14h52" opacity="0.55" />
        <path d="M24 26h24M24 31h14" opacity="0.55" />
      </g>
    </svg>
  );
}

type Props = {
  variant?: EmptyVariant;
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
};

export default function EmptyState({ variant = "none", title, hint, action, className }: Props) {
  return (
    <div className={`zf-empty-state ${className ?? ""}`} data-testid="empty-state">
      <div className="zf-empty-state-art">
        <Illustration variant={variant} />
      </div>
      <p className="zf-empty-state-title">{title}</p>
      {hint && <p className="zf-empty-state-hint">{hint}</p>}
      {action && <div className="zf-empty-state-action">{action}</div>}
    </div>
  );
}

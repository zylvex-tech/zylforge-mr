/**
 * OpIcon — code-authored inline icon for every planning operation
 * (Master Prompt C, Step 3). One visual language: 24×24 grid, 2 px stroke,
 * currentColor, round caps — icons inherit the button's text colour, so the
 * selected state keeps working without per-state image swaps.
 *
 * The test suite fails if an operation exists in `OPERATIONS` (ModellingPanel)
 * but has no glyph here, so icons can never drift behind the op list.
 */

import type { ReactNode } from "react";

const S = { fill: "none", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Every glyph is drawn in a 24×24 viewBox with stroke=currentColor. */
const GLYPHS: Record<string, ReactNode> = {
  // ── Primitives ────────────────────────────────────────────────────────
  create_box: (
    <g {...S}>
      <path d="M4 8.5 12 4.5l8 4v7l-8 4-8-4z" />
      <path d="M4 8.5 12 12.5l8-4M12 12.5v7.5" />
    </g>
  ),
  create_cylinder: (
    <g {...S}>
      <ellipse cx="12" cy="6" rx="7" ry="2.6" />
      <path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" />
    </g>
  ),
  create_sphere: (
    <g {...S}>
      <circle cx="12" cy="12" r="8" />
      <ellipse cx="12" cy="12" rx="3.4" ry="8" />
    </g>
  ),
  create_cone: (
    <g {...S}>
      <path d="M12 3.5 18.5 17M12 3.5 5.5 17" />
      <ellipse cx="12" cy="17" rx="6.5" ry="2.4" />
    </g>
  ),
  create_torus: (
    <g {...S}>
      <ellipse cx="12" cy="12" rx="9" ry="5.5" />
      <ellipse cx="12" cy="11.4" rx="3.6" ry="1.9" />
    </g>
  ),
  create_wedge: (
    <g {...S}>
      <path d="M4 18h16L4 6z" />
      <path d="M4 6v12" />
    </g>
  ),
  create_naca_airfoil: (
    <g {...S}>
      {/* A cambered wing section: upper and lower surfaces meeting at a sharp
          trailing edge, with the mean camber line dashed. */}
      <path d="M3 13.5c4.5-4 10-5.4 18-4.2-6-1.4-6.6 2.4-18 4.2z" />
      <path d="M3 13.5c7-2.6 12-2.4 18 .9" strokeDasharray="2 2" />
    </g>
  ),
  create_naca5_digit_airfoil: (
    <g {...S}>
      <path d="M3 14c5-4 11-5 18-4-6-1-7 3-18 4z" />
      <path d="M3 14c6-3 11-2 18 1" strokeDasharray="2 2" />
      <path d="M6 5h2M6 7h4" />
    </g>
  ),
  extrude_imported_airfoil: (
    <g {...S}>
      <path d="M4 19h16" />
      <path d="M12 3.5v11M12 14.5l-3-3M12 14.5l3-3" />
      <path d="M4 8h6M14 8h6" />
    </g>
  ),
  create_wing: (
    <g {...S}>
      <path d="M4 9c5-2 8-2 12 0l4 2c-5 2-12 2-16 0z" />
      <path d="M4 13c4 2 7 2 12 0" />
      <path d="M20 11v7M16 11v7" />
    </g>
  ),
  // ── Sketch-driven ─────────────────────────────────────────────────────
  extrude_profile: (
    <g {...S}>
      <rect x="4" y="13" width="16" height="6" rx="1" />
      <path d="M8 9V4.5M8 4.5 6 6.7M8 4.5l2 2.2M16 9V4.5M16 4.5l-2 2.2M16 4.5l2 2.2" />
    </g>
  ),
  cut_extrude: (
    <g {...S}>
      <rect x="4" y="13" width="16" height="6" rx="1" />
      <path d="M9 9V4.5M9 4.5 7 6.7M9 4.5l2 2.2" />
      <circle cx="17" cy="7" r="3" strokeDasharray="2 2" />
    </g>
  ),
  revolve_active: (
    <g {...S}>
      <path d="M9 4v16" />
      <path d="M9 6c5 0 8 2.7 8 6s-3 6-8 6" strokeDasharray="0" />
      <path d="M9 6c2.6 1 4 2.7 4 6s-1.4 5-4 6" />
    </g>
  ),
  revolve_cut: (
    <g {...S}>
      <path d="M9 4v16" />
      <path d="M9 6c5 0 8 2.7 8 6s-3 6-8 6" strokeDasharray="2.5 2.5" />
      <path d="M13 9.5h5M15.5 7v5" />
    </g>
  ),
  sweep_active: (
    <g {...S}>
      <path d="M4 18c4-11 10-11 14-4" />
      <circle cx="19.4" cy="12.6" r="2.6" />
    </g>
  ),
  sweep_spline: (
    <g {...S}>
      <path d="M3.5 17c2.5-9 6-9 8.5-5s6 4 8-3" />
      <circle cx="19.6" cy="8.4" r="2.4" />
      <circle cx="4.5" cy="16.4" r="1.2" />
    </g>
  ),
  sweep_cut: (
    <g {...S}>
      <path d="M4 17c3.5-9 9-9 13-3" strokeDasharray="2.5 2.5" />
      <circle cx="18.6" cy="12.6" r="2.4" strokeDasharray="2 2" />
      <path d="M13.5 5.5h6M16.5 2.5v6" />
    </g>
  ),
  loft_active: (
    <g {...S}>
      <rect x="4.5" y="4.5" width="7" height="5" rx="1" />
      <circle cx="15.5" cy="16.5" r="3.5" />
      <path d="M7.8 9.5 13.3 14M11.5 7 17.5 14.4" />
    </g>
  ),
  loft_cut: (
    <g {...S}>
      <rect x="4.5" y="4.5" width="7" height="5" rx="1" strokeDasharray="2 2" />
      <circle cx="15.5" cy="16.5" r="3.5" strokeDasharray="2 2" />
      <path d="M13.5 10.5h6M16.5 7.5v6" />
    </g>
  ),
  bspline_solid: (
    <g {...S}>
      <path d="M3.5 15c3-8 6-8 8.5-4s6 3.5 8.5-3" />
      <path d="M3.5 19c3-8 6-8 8.5-4s6 3.5 8.5-3" />
      <path d="M3.5 15v4M20.5 8v4" />
    </g>
  ),
  // ── Modify ────────────────────────────────────────────────────────────
  boolean_active: (
    <g {...S}>
      <circle cx="9.5" cy="12" r="5.5" />
      <circle cx="15" cy="12" r="5.5" />
    </g>
  ),
  fillet_active: (
    <g {...S}>
      <path d="M4 20V10C4 6.7 6.7 4 10 4h10" />
      <path d="M4 20h6c5.5 0 10-4.5 10-10V4" strokeDasharray="3 3" />
    </g>
  ),
  chamfer_active: (
    <g {...S}>
      <path d="M4 20V10l6-6h10" />
      <path d="M10 10 4 10M10 10V4" strokeDasharray="3 3" />
    </g>
  ),
  offset_face: (
    <g {...S}>
      <rect x="4" y="6" width="11" height="12" rx="1" />
      <path d="M18 4.5h2v15h-2M4.5 4.5h-2M4.5 19.5h-2" />
    </g>
  ),
  offset_active: (
    <g {...S}>
      <circle cx="10" cy="12" r="5.5" />
      <path d="M18.5 12a8.5 8.5 0 0 0-3-6.5M18.5 12a8.5 8.5 0 0 1-3 6.5" strokeDasharray="2.5 2.5" />
      <path d="M15.5 5.5v-3M15.5 5.5h-3M15.5 18.5v3M15.5 18.5h3" />
    </g>
  ),
  scale_active: (
    <g {...S}>
      <rect x="7" y="7" width="10" height="10" rx="1" />
      <path d="M3 3l4 4M3 3v4M3 3h4M21 21l-4-4M21 21v-4M21 21h-4" />
    </g>
  ),
  rotate_active: (
    <g {...S}>
      <path d="M20 12a8 8 0 1 1-2.3-5.7" />
      <path d="M20 3.5V7h-3.5" />
    </g>
  ),
  shell_active: (
    <g {...S}>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      <rect x="8" y="8" width="8" height="8" rx="0.8" strokeDasharray="2 2" />
    </g>
  ),
  draft_angle: (
    <g {...S}>
      <path d="M6 5h12M6 5 8 19h8l2-14" />
    </g>
  ),
  // ── Feature (subtract / add) ──────────────────────────────────────────
  hole_active: (
    <g {...S}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" strokeDasharray="2 2" />
    </g>
  ),
  helical_thread: (
    <g {...S}>
      <path d="M7 5.5c10 0 10 2.6 0 2.6s-10 2.6 0 2.6 10 2.6 0 2.6-10 2.6 0 2.6 10 2.6 10 2.6 0 2.6" />
    </g>
  ),
  rib_active: (
    <g {...S}>
      <path d="M4 19h16" />
      <path d="M12 19V7l5 5" />
    </g>
  ),
  web_active: (
    <g {...S}>
      <path d="M4 19h16" />
      <path d="M7 19v-5M12 19v-8M17 19v-5" />
      <path d="M9.5 14 12 11l2.5 3" />
    </g>
  ),
  split_body: (
    <g {...S}>
      <rect x="4" y="5" width="16" height="14" rx="1" />
      <path d="M12 3v18" strokeDasharray="2.5 2.5" />
      <path d="M8 8.5h0M8 15.5h0" />
    </g>
  ),
  sew_active: (
    <g {...S}>
      <rect x="4" y="8" width="7" height="8" rx="1" />
      <rect x="13" y="8" width="7" height="8" rx="1" />
      <path d="M11 10.5 13 12l-2 1.5 2 1.5" strokeDasharray="0" />
    </g>
  ),
  clean_active: (
    <g {...S}>
      <path d="M5 19h9" />
      <path d="M9 19V9a3 3 0 0 1 6 0" />
      <path d="M15 9l4-4M19 9l-4-4" opacity="0" />
      <path d="M17 5.5 19.5 8M19.5 5.5 17 8" />
    </g>
  ),
  // ── Pattern ───────────────────────────────────────────────────────────
  rect_pattern_active: (
    <g {...S}>
      <rect x="4" y="4" width="6" height="6" rx="0.8" />
      <rect x="14" y="4" width="6" height="6" rx="0.8" strokeDasharray="2 2" />
      <rect x="4" y="14" width="6" height="6" rx="0.8" strokeDasharray="2 2" />
      <rect x="14" y="14" width="6" height="6" rx="0.8" strokeDasharray="2 2" />
    </g>
  ),
  circ_pattern_active: (
    <g {...S}>
      <circle cx="12" cy="12" r="3" />
      <circle cx="12" cy="4.5" r="1.6" strokeDasharray="2 2" />
      <circle cx="18.3" cy="8.2" r="1.6" strokeDasharray="2 2" />
      <circle cx="18.3" cy="15.8" r="1.6" strokeDasharray="2 2" />
      <circle cx="12" cy="19.5" r="1.6" strokeDasharray="2 2" />
      <circle cx="5.7" cy="15.8" r="1.6" strokeDasharray="2 2" />
      <circle cx="5.7" cy="8.2" r="1.6" strokeDasharray="2 2" />
    </g>
  ),
  path_pattern_active: (
    <g {...S}>
      <path d="M4 19c5 0 3-12 9-12s3 5 7 5" strokeDasharray="2 2" />
      <circle cx="4.5" cy="18.5" r="2" />
      <circle cx="12" cy="7" r="2" />
      <circle cx="19.5" cy="12" r="2" />
    </g>
  ),
  mirror_active: (
    <g {...S}>
      <path d="M12 3v18" strokeDasharray="3 3" />
      <path d="M9 7v10L4 12z" />
      <path d="M15 7v10l5-5z" strokeDasharray="2 2" />
    </g>
  ),
  // ── References ────────────────────────────────────────────────────────
  create_work_plane: (
    <g {...S}>
      <path d="M4 15.5 12 8.5l8 7-8 7z" />
    </g>
  ),
  create_work_axis: (
    <g {...S}>
      <path d="M4 20 20 4" strokeDasharray="4 3" />
      <circle cx="4" cy="20" r="1.4" />
      <circle cx="20" cy="4" r="1.4" />
    </g>
  ),
};

export type OpIconProps = {
  id: string;
  /** Pixel size; defaults to the toolbar's 16px optical size. */
  size?: number;
  className?: string;
};

export default function OpIcon({ id, size = 16, className }: OpIconProps) {
  const glyph = GLYPHS[id];
  if (!glyph) return null;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {glyph}
    </svg>
  );
}

/** Test surface: the full set of op ids that have glyphs. */
export const OP_ICON_IDS: string[] = Object.keys(GLYPHS).sort();

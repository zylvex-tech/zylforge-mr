/**
 * Motion policy — which atmosphere a theme uses, how visible it is, and which
 * surfaces may carry ambient motion.
 *
 * Atmosphere is derived from the authoritative `colorScheme` property in
 * `themeRegistry.ts`, not from a hand-written list. The brief's initial source
 * mapping placed Alloy and Field on the light atmosphere; the runtime tokens,
 * `themeRegistry.ts` and the staging package's `EIGHT_THEME_COMPATIBILITY.md`
 * all record them as dark. Mapping follows the runtime. See
 * `docs/website/IMMERSIVE_RC_BASELINE_2026-09-24.md` §7.1.
 */
import { THEME_IDS, THEME_REGISTRY, type ThemeId } from "./themeRegistry";

export type Atmosphere = "dark" | "light";

/**
 * Effective visibility of the ambient layer, per theme.
 *
 * The brief specifies dark ≈0.28–0.42 and light ≈0.16–0.30, with the exact
 * value settled by contrast testing. The values below are the measured
 * outcome; see `IMMERSIVE_THEME_VALIDATION.md` for the contrast pairs that
 * produced them.
 */
export const AMBIENT_OPACITY: Record<ThemeId, number> = {
  zylforge: 0.34,
  forge: 0.32,
  precision: 0.22,
  blueprint: 0.36,
  alloy: 0.3,
  field: 0.3,
  midnight: 0.38,
  ocean: 0.38,
};

/**
 * Scrim strength over the video. The scrim carries the theme canvas colour so
 * that text sits on a predictable surface regardless of the video frame.
 */
export const AMBIENT_SCRIM: Record<ThemeId, number> = {
  zylforge: 0.62,
  forge: 0.6,
  precision: 0.58,
  blueprint: 0.6,
  alloy: 0.6,
  field: 0.62,
  midnight: 0.6,
  ocean: 0.6,
};

export function atmosphereFor(theme: ThemeId): Atmosphere {
  return THEME_REGISTRY[theme].colorScheme === "light" ? "light" : "dark";
}

export function opacityFor(theme: ThemeId): number {
  return AMBIENT_OPACITY[theme] ?? 0.32;
}

export function scrimFor(theme: ThemeId): number {
  return AMBIENT_SCRIM[theme] ?? 0.6;
}

/** Every theme and the atmosphere it resolves to. Used by the verifier. */
export const THEME_ATMOSPHERE: Record<ThemeId, Atmosphere> = Object.fromEntries(
  THEME_IDS.map((id) => [id, atmosphereFor(id)]),
) as Record<ThemeId, Atmosphere>;

/**
 * Surfaces that may carry ambient motion.
 *
 * The staging motion specification permits ambient motion only on the
 * overview surfaces and prohibits it on legal, documentation, trust/evidence,
 * form-entry, accessibility and release-evidence surfaces. The homepage is
 * the only place ambient motion runs at full strength; elsewhere it is
 * restricted to a controlled cinematic window.
 */
const AMBIENT_ALLOWED_EXACT = new Set<string>([
  "/",
  "/products/zylforge-engineering/",
  "/products/zylcode/",
  "/products/zylforge-learn/",
  "/services/",
  "/services/fabrication-job-pack/",
  "/learn/",
  "/aeri/",
  "/gallery/",
]);

/**
 * Route families that must never carry ambient motion, whatever else matches.
 * These are reading, legal, trust, form-entry, accessibility and release
 * surfaces where a moving background would harm comprehension or imply
 * evidence that does not exist.
 */
const AMBIENT_PROHIBITED_PREFIXES = [
  "/legal/",
  "/docs/",
  "/trust/",
  "/evidence/",
  "/limitations/",
  "/accessibility/",
  "/releases/",
  "/release-evidence/",
  "/contact/",
  "/request-quote/",
  "/request-job-pack/",
  "/assistant/",
  "/search/",
];

export function ambientAllowedOn(path: string): boolean {
  const normalised = path.endsWith("/") ? path : path + "/";
  if (AMBIENT_PROHIBITED_PREFIXES.some((p) => normalised.startsWith(p))) {
    return false;
  }
  return AMBIENT_ALLOWED_EXACT.has(normalised);
}

/**
 * Routes where the ambient layer may run at full-strength, edge-to-edge
 * visibility. Everywhere else that permits ambient motion shows it through a
 * bounded cinematic window instead.
 */
const AMBIENT_FULL_BLEED = new Set<string>([
  "/",
  "/products/zylforge-engineering/",
  "/services/",
  "/aeri/",
]);

export function ambientFullBleedOn(path: string): boolean {
  const normalised = path.endsWith("/") ? path : path + "/";
  return AMBIENT_FULL_BLEED.has(normalised);
}

/**
 * Surfaces that may carry the drawn engineering field.
 *
 * This is deliberately broader than the video policy above, and the reason is
 * cost rather than taste. The video layer is a multi-megabyte download that
 * runs a hardware decoder, so it is restricted to the handful of overview
 * surfaces where it earns its weight. The field is drawn in code: it costs no
 * network bytes, its fill rate is bounded by a DPR cap and a 30 fps target,
 * and it stops entirely on a hidden document. On a reading surface it is a
 * faint lattice behind translucent panels, which is the site's own blueprint
 * identity rather than a distraction.
 *
 * The prohibition list is shared with the video policy and is not relaxed. It
 * covers legal, documentation, trust, evidence, limitations, accessibility,
 * release-evidence, form-entry, assistant and search surfaces — the places
 * where a moving or drawn background would either harm comprehension or imply
 * evidence that does not exist.
 */
export function fieldAllowedOn(path: string): boolean {
  const normalised = path.endsWith("/") ? path : path + "/";
  if (AMBIENT_PROHIBITED_PREFIXES.some((p) => normalised.startsWith(p))) {
    return false;
  }
  return true;
}

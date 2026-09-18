/**
 * ZylForge Website Theme Registry
 * Provisional website mapping; no canonical eight-theme parity. Sources:
 * - Desktop application (apps/desktop/src/domain/theme.ts)
 * - Android application (app/src/main/java/.../Theme.kt)
 * - ZylForge brand guidelines (docs/brand/BRAND.md)
 */

export const THEME_IDS = [
  "zylforge",
  "forge",
  "precision",
  "blueprint",
  "alloy",
  "field",
  "midnight",
  "ocean",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeMetadata {
  id: ThemeId;
  label: string;
  shortLabel: string;
  description: string;
  source: "brand" | "desktop-source" | "android-source";
  isProvisional: boolean;
  colorScheme: "dark" | "light";
  previewColors: [string, string, string]; // [background, surface, accent]
}

export const THEME_REGISTRY: Record<ThemeId, ThemeMetadata> = {
  zylforge: {
    id: "zylforge",
    label: "ZylForge",
    shortLabel: "ZylForge",
    description:
      "Graphite Zinc-950 canvas with Aurora Teal and Cobalt Blue engineering accents.",
    source: "brand",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#09090b", "#18181b", "#00d4c8"],
  },
  forge: {
    id: "forge",
    label: "Forge",
    shortLabel: "Forge",
    description:
      "Warm graphite base, steel mid-tones, and industrial copper accent.",
    source: "desktop-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#1e1e20", "#2a2a2d", "#d97706"],
  },
  precision: {
    id: "precision",
    label: "Precision Light",
    shortLabel: "Precision",
    description:
      "Clean daylight engineering environment with high-contrast royal blue.",
    source: "desktop-source",
    isProvisional: true,
    colorScheme: "light",
    previewColors: ["#f5f7fa", "#ffffff", "#2563eb"],
  },
  blueprint: {
    id: "blueprint",
    label: "Blueprint",
    shortLabel: "Blueprint",
    description:
      "Technical drafting blue inspired by precision engineering schematics.",
    source: "desktop-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#0c1e38", "#122a4a", "#60a5fa"],
  },
  alloy: {
    id: "alloy",
    label: "Alloy",
    shortLabel: "Alloy",
    description:
      "Precision aluminium, slate, and graphite equipment aesthetic.",
    source: "desktop-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#2e3238", "#383d44", "#94a3b8"],
  },
  field: {
    id: "field",
    label: "Field",
    shortLabel: "Field",
    description: "Warm workshop palette with amber interaction colors.",
    source: "desktop-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#2d2820", "#3a352c", "#f59e0b"],
  },
  midnight: {
    id: "midnight",
    label: "Midnight",
    shortLabel: "Midnight",
    description:
      "Android Midnight-derived palette with lighter indigo interaction colors.",
    source: "android-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#0f0f23", "#1a1a2e", "#a5b4fc"],
  },
  ocean: {
    id: "ocean",
    label: "Ocean",
    shortLabel: "Ocean",
    description:
      "Android Ocean-derived palette with lighter cyan interaction colors.",
    source: "android-source",
    isProvisional: true,
    colorScheme: "dark",
    previewColors: ["#0c1222", "#162032", "#67e8f9"],
  },
};

export const DEFAULT_THEME_ID: ThemeId = "zylforge";
export const THEME_STORAGE_KEY = "zf-theme";

export function isThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === "string" &&
    (THEME_IDS as readonly string[]).includes(value)
  );
}

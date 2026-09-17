/**
 * ZylForge Website Theme Registry
 * Maps 8 canonical and provisional themes derived from:
 * - Desktop application (apps/desktop/src/domain/theme.ts)
 * - Android application (app/src/main/java/.../Theme.kt)
 * - ZylForge brand guidelines (docs/brand/BRAND.md)
 */

export const THEME_IDS = [
  'zylforge',
  'forge',
  'precision',
  'blueprint',
  'alloy',
  'field',
  'midnight',
  'ocean',
] as const

export type ThemeId = (typeof THEME_IDS)[number]

export interface ThemeMetadata {
  id: ThemeId
  label: string
  shortLabel: string
  description: string
  source: 'brand' | 'desktop-canonical' | 'mobile-canonical'
  isProvisional: boolean
  colorScheme: 'dark' | 'light'
  previewColors: [string, string, string] // [background, surface, accent]
}

export const THEME_REGISTRY: Record<ThemeId, ThemeMetadata> = {
  zylforge: {
    id: 'zylforge',
    label: 'ZylForge Brand (Default)',
    shortLabel: 'ZylForge',
    description: 'Graphite Zinc-950 canvas with Aurora Teal and Cobalt Blue engineering accents.',
    source: 'brand',
    isProvisional: false,
    colorScheme: 'dark',
    previewColors: ['#09090b', '#18181b', '#00d4c8'],
  },
  forge: {
    id: 'forge',
    label: 'Forge (Workstation)',
    shortLabel: 'Forge',
    description: 'Warm graphite base, steel mid-tones, and industrial copper accent.',
    source: 'desktop-canonical',
    isProvisional: false,
    colorScheme: 'dark',
    previewColors: ['#1e1e20', '#363639', '#d97706'],
  },
  precision: {
    id: 'precision',
    label: 'Precision Light',
    shortLabel: 'Precision',
    description: 'Clean daylight engineering environment with high-contrast royal blue.',
    source: 'desktop-canonical',
    isProvisional: false,
    colorScheme: 'light',
    previewColors: ['#f5f7fa', '#ffffff', '#2563eb'],
  },
  blueprint: {
    id: 'blueprint',
    label: 'Blueprint Technical',
    shortLabel: 'Blueprint',
    description: 'Technical drafting blue inspired by precision engineering schematics.',
    source: 'desktop-canonical',
    isProvisional: false,
    colorScheme: 'dark',
    previewColors: ['#0c1e38', '#1a3a5c', '#60a5fa'],
  },
  alloy: {
    id: 'alloy',
    label: 'Alloy Workstation',
    shortLabel: 'Alloy',
    description: 'Precision aluminium, slate, and graphite equipment aesthetic.',
    source: 'desktop-canonical',
    isProvisional: false,
    colorScheme: 'dark',
    previewColors: ['#2e3238', '#444a52', '#94a3b8'],
  },
  field: {
    id: 'field',
    label: 'Field Operations',
    shortLabel: 'Field',
    description: 'High-contrast workshop environment with safety-critical amber accents.',
    source: 'desktop-canonical',
    isProvisional: false,
    colorScheme: 'dark',
    previewColors: ['#2d2820', '#48423a', '#f59e0b'],
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Indigo (Mobile)',
    shortLabel: 'Midnight',
    description: 'Deep space slate-900 canvas with violet/indigo technical highlights.',
    source: 'mobile-canonical',
    isProvisional: true,
    colorScheme: 'dark',
    previewColors: ['#0f172a', '#1e293b', '#818cf8'],
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean Maritime (Mobile)',
    shortLabel: 'Ocean',
    description: 'Deep maritime navy with hydrodynamic cyan accents.',
    source: 'mobile-canonical',
    isProvisional: true,
    colorScheme: 'dark',
    previewColors: ['#0c1222', '#162032', '#38bdf8'],
  },
}

export const DEFAULT_THEME_ID: ThemeId = 'zylforge'
export const THEME_STORAGE_KEY = 'zf-theme'

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value)
}

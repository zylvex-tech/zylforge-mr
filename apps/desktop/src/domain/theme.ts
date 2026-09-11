export const THEME_IDS = [
  "forge",
  "precision",
  "blueprint",
  "alloy",
  "field",
  "aurora",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const REQUIRED_THEME_TOKENS = [
  "--zf-surface-app",
  "--zf-surface-panel",
  "--zf-surface-panel-raised",
  "--zf-surface-panel-sunken",
  "--zf-surface-overlay",
  "--zf-surface-input",
  "--zf-surface-glass",
  "--zf-app-background",
  "--zf-panel-highlight",
  "--zf-grid-line",
  "--zf-shadow-overlay",
  "--zf-accent-glow",
  "--zf-text-primary",
  "--zf-text-secondary",
  "--zf-text-muted",
  "--zf-text-disabled",
  "--zf-text-inverse",
  "--zf-border-subtle",
  "--zf-border-default",
  "--zf-border-strong",
  "--zf-border-focus",
  "--zf-accent",
  "--zf-accent-hover",
  "--zf-accent-active",
  "--zf-accent-muted",
  "--zf-accent-contrast",
  "--zf-status-success",
  "--zf-status-warning",
  "--zf-status-error",
  "--zf-status-info",
  "--zf-status-neutral",
  "--zf-status-warning-contrast",
  "--zf-focus-ring",
  "--zf-selection",
  "--zf-hover",
  "--zf-active",
  "--zf-disabled",
  "--zf-engineering-valid",
  "--zf-engineering-invalid",
  "--zf-engineering-warning",
  "--zf-engineering-unverified",
  "--zf-engineering-live",
  "--zf-engineering-coming-online",
  "--zf-engineering-planned",
  "--zf-engineering-future",
  /* Glass */
  "--zf-glass-bg",
  "--zf-glass-border",
  "--zf-glass-blur",
  /* Glow */
  "--zf-glow-accent",
  "--zf-glow-accent-sm",
  "--zf-glow-accent-ring",
  /* Motion */
  "--zf-ease",
  "--zf-dur-fast",
  "--zf-dur",
  "--zf-dur-slow",
  /* Focus ring (box-shadow form) */
  "--zf-focus-ring-shadow",
] as const;

export type ThemeToken = (typeof REQUIRED_THEME_TOKENS)[number];
export type ThemeTokens = Record<ThemeToken, string>;

const COMMON_STATUS = {
  "--zf-status-success": "#22c55e",
  "--zf-status-warning": "#f59e0b",
  "--zf-status-error": "#ef4444",
  "--zf-status-info": "#3b82f6",
  "--zf-status-neutral": "#64748b",
  "--zf-status-warning-contrast": "#1c1917",
  "--zf-engineering-valid": "#22c55e",
  "--zf-engineering-invalid": "#ef4444",
  "--zf-engineering-warning": "#f59e0b",
  "--zf-engineering-unverified": "#94a3b8",
  "--zf-engineering-live": "#22c55e",
  "--zf-engineering-coming-online": "#f59e0b",
  "--zf-engineering-planned": "#94a3b8",
  "--zf-engineering-future": "#38bdf8",
} satisfies Partial<ThemeTokens>;

type GlassGlowMotion = {
  "--zf-glass-bg": string;
  "--zf-glass-border": string;
  "--zf-glass-blur": string;
  "--zf-glow-accent": string;
  "--zf-glow-accent-sm": string;
  "--zf-glow-accent-ring": string;
  "--zf-ease": string;
  "--zf-dur-fast": string;
  "--zf-dur": string;
  "--zf-dur-slow": string;
  "--zf-focus-ring-shadow": string;
};

const GLASS_GLOW_MOTION: Record<ThemeId, GlassGlowMotion> = {
  forge: {
    "--zf-glass-bg": "rgba(30, 30, 32, 0.88)",
    "--zf-glass-border": "rgba(82, 82, 82, 0.4)",
    "--zf-glass-blur": "blur(16px) saturate(140%)",
    "--zf-glow-accent": "0 0 60px rgba(217, 119, 6, 0.1)",
    "--zf-glow-accent-sm": "0 0 24px rgba(217, 119, 6, 0.12)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(217, 119, 6, 0.35), 0 0 24px rgba(217, 119, 6, 0.1)",
    "--zf-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--zf-dur-fast": "120ms",
    "--zf-dur": "200ms",
    "--zf-dur-slow": "350ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(217, 119, 6, 0.3)",
  },
  precision: {
    "--zf-glass-bg": "rgba(255, 255, 255, 0.92)",
    "--zf-glass-border": "rgba(203, 213, 225, 0.5)",
    "--zf-glass-blur": "blur(16px) saturate(140%)",
    "--zf-glow-accent": "0 0 60px rgba(37, 99, 235, 0.08)",
    "--zf-glow-accent-sm": "0 0 20px rgba(37, 99, 235, 0.1)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(37, 99, 235, 0.3), 0 0 20px rgba(37, 99, 235, 0.08)",
    "--zf-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--zf-dur-fast": "120ms",
    "--zf-dur": "200ms",
    "--zf-dur-slow": "350ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(37, 99, 235, 0.25)",
  },
  blueprint: {
    "--zf-glass-bg": "rgba(15, 35, 65, 0.9)",
    "--zf-glass-border": "rgba(59, 100, 160, 0.4)",
    "--zf-glass-blur": "blur(16px) saturate(140%)",
    "--zf-glow-accent": "0 0 60px rgba(96, 165, 250, 0.1)",
    "--zf-glow-accent-sm": "0 0 24px rgba(96, 165, 250, 0.12)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(96, 165, 250, 0.35), 0 0 24px rgba(96, 165, 250, 0.1)",
    "--zf-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--zf-dur-fast": "120ms",
    "--zf-dur": "200ms",
    "--zf-dur-slow": "350ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(96, 165, 250, 0.3)",
  },
  alloy: {
    "--zf-glass-bg": "rgba(38, 42, 48, 0.88)",
    "--zf-glass-border": "rgba(100, 116, 139, 0.35)",
    "--zf-glass-blur": "blur(16px) saturate(140%)",
    "--zf-glow-accent": "0 0 60px rgba(100, 116, 139, 0.08)",
    "--zf-glow-accent-sm": "0 0 24px rgba(100, 116, 139, 0.1)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(100, 116, 139, 0.3), 0 0 24px rgba(100, 116, 139, 0.08)",
    "--zf-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--zf-dur-fast": "120ms",
    "--zf-dur": "200ms",
    "--zf-dur-slow": "350ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(100, 116, 139, 0.25)",
  },
  field: {
    "--zf-glass-bg": "rgba(45, 40, 35, 0.9)",
    "--zf-glass-border": "rgba(146, 130, 100, 0.4)",
    "--zf-glass-blur": "blur(14px) saturate(130%)",
    "--zf-glow-accent": "0 0 50px rgba(245, 158, 11, 0.1)",
    "--zf-glow-accent-sm": "0 0 20px rgba(245, 158, 11, 0.12)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(245, 158, 11, 0.35), 0 0 20px rgba(245, 158, 11, 0.1)",
    "--zf-ease": "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    "--zf-dur-fast": "100ms",
    "--zf-dur": "180ms",
    "--zf-dur-slow": "300ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(245, 158, 11, 0.35)",
  },
  aurora: {
    "--zf-glass-bg": "rgba(25, 25, 45, 0.85)",
    "--zf-glass-border": "rgba(100, 80, 160, 0.35)",
    "--zf-glass-blur": "blur(20px) saturate(180%)",
    "--zf-glow-accent": "0 0 80px rgba(34, 211, 238, 0.15)",
    "--zf-glow-accent-sm": "0 0 30px rgba(34, 211, 238, 0.18)",
    "--zf-glow-accent-ring": "0 0 0 1px rgba(34, 211, 238, 0.4), 0 0 30px rgba(34, 211, 238, 0.15)",
    "--zf-ease": "cubic-bezier(0.16, 1, 0.3, 1)",
    "--zf-dur-fast": "150ms",
    "--zf-dur": "250ms",
    "--zf-dur-slow": "400ms",
    "--zf-focus-ring-shadow": "0 0 0 3px rgba(34, 211, 238, 0.3)",
  },
};

function createTheme(
  values: Omit<ThemeTokens, keyof typeof COMMON_STATUS | keyof GlassGlowMotion>,
  id: ThemeId,
): ThemeTokens {
  return { ...values, ...COMMON_STATUS, ...GLASS_GLOW_MOTION[id] } as ThemeTokens;
}

export const THEME_TOKENS: Record<ThemeId, ThemeTokens> = {
  // ─── FORGE ─── Warm professional engineering environment.
  // Graphite base, warm off-white text, steel mid-tones, copper/orange accent.
  // Not black-on-black. Not gaming UI. Reads well for long sessions.
  forge: createTheme({
    "--zf-surface-app": "#1e1e20",
    "--zf-surface-panel": "#2a2a2d",
    "--zf-surface-panel-raised": "#363639",
    "--zf-surface-panel-sunken": "#161618",
    "--zf-surface-overlay": "#2a2a2dcc",
    "--zf-surface-input": "#222225",
    "--zf-surface-glass": "rgba(30, 30, 32, 0.88)",
    "--zf-app-background": "linear-gradient(160deg, #1a1a1c 0%, #1e1e20 50%, #22201e 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(255, 255, 255, 0.04), transparent 40%)",
    "--zf-grid-line": "rgba(217, 119, 6, 0.04)",
    "--zf-shadow-overlay": "0 16px 48px rgba(0, 0, 0, 0.45)",
    "--zf-accent-glow": "0 0 24px rgba(217, 119, 6, 0.15)",
    "--zf-text-primary": "#f0ece6",
    "--zf-text-secondary": "#b8b2a8",
    "--zf-text-muted": "#8a8478",
    "--zf-text-disabled": "#5c5850",
    "--zf-text-inverse": "#1e1e20",
    "--zf-border-subtle": "#333336",
    "--zf-border-default": "#484848",
    "--zf-border-strong": "#6b6b6b",
    "--zf-border-focus": "#d97706",
    "--zf-accent": "#d97706",
    "--zf-accent-hover": "#ea9a24",
    "--zf-accent-active": "#b45309",
    "--zf-accent-muted": "#451a03",
    "--zf-accent-contrast": "#1e1e20",
    "--zf-focus-ring": "#d97706",
    "--zf-selection": "#451a03",
    "--zf-hover": "#363639",
    "--zf-active": "#451a03",
    "--zf-disabled": "#2a2a2d",
  }, "forge"),

  // ─── PRECISION LIGHT ─── True daylight engineering environment.
  // Clean neutral canvas, white/soft-grey surfaces, charcoal typography,
  // blue technical accents. High legibility for long sessions.
  precision: createTheme({
    "--zf-surface-app": "#f5f7fa",
    "--zf-surface-panel": "#ffffff",
    "--zf-surface-panel-raised": "#f8fafc",
    "--zf-surface-panel-sunken": "#e8ecf1",
    "--zf-surface-overlay": "#ffffffee",
    "--zf-surface-input": "#ffffff",
    "--zf-surface-glass": "rgba(255, 255, 255, 0.92)",
    "--zf-app-background": "linear-gradient(160deg, #f0f4f8 0%, #f5f7fa 50%, #f8f6f4 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(255, 255, 255, 0.9), transparent 45%)",
    "--zf-grid-line": "rgba(37, 99, 235, 0.06)",
    "--zf-shadow-overlay": "0 12px 36px rgba(15, 23, 42, 0.1)",
    "--zf-accent-glow": "0 0 20px rgba(37, 99, 235, 0.1)",
    "--zf-text-primary": "#1a1a2e",
    "--zf-text-secondary": "#4a5568",
    "--zf-text-muted": "#718096",
    "--zf-text-disabled": "#a0aec0",
    "--zf-text-inverse": "#ffffff",
    "--zf-border-subtle": "#e2e8f0",
    "--zf-border-default": "#cbd5e1",
    "--zf-border-strong": "#94a3b8",
    "--zf-border-focus": "#2563eb",
    "--zf-accent": "#2563eb",
    "--zf-accent-hover": "#3b82f6",
    "--zf-accent-active": "#1d4ed8",
    "--zf-accent-muted": "#dbeafe",
    "--zf-accent-contrast": "#ffffff",
    "--zf-focus-ring": "#2563eb",
    "--zf-selection": "#dbeafe",
    "--zf-hover": "#f8fafc",
    "--zf-active": "#e0ecff",
    "--zf-disabled": "#e8ecf1",
  }, "precision"),

  // ─── BLUEPRINT ─── Technical drawing-inspired.
  // Controlled blueprint blue, crisp white technical surfaces where appropriate.
  // Drafting-grid influence used sparingly.
  blueprint: createTheme({
    "--zf-surface-app": "#0c1e38",
    "--zf-surface-panel": "#122a4a",
    "--zf-surface-panel-raised": "#1a3a5c",
    "--zf-surface-panel-sunken": "#081528",
    "--zf-surface-overlay": "#122a4acc",
    "--zf-surface-input": "#0f2440",
    "--zf-surface-glass": "rgba(15, 35, 65, 0.9)",
    "--zf-app-background": "linear-gradient(160deg, #081528 0%, #0c1e38 50%, #102848 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(147, 197, 253, 0.06), transparent 40%)",
    "--zf-grid-line": "rgba(96, 165, 250, 0.08)",
    "--zf-shadow-overlay": "0 16px 48px rgba(2, 8, 20, 0.5)",
    "--zf-accent-glow": "0 0 24px rgba(96, 165, 250, 0.15)",
    "--zf-text-primary": "#e8f0fe",
    "--zf-text-secondary": "#a8c4e0",
    "--zf-text-muted": "#6b8db5",
    "--zf-text-disabled": "#4a6a8a",
    "--zf-text-inverse": "#0c1e38",
    "--zf-border-subtle": "#1a3a5c",
    "--zf-border-default": "#2a5080",
    "--zf-border-strong": "#4a78a8",
    "--zf-border-focus": "#60a5fa",
    "--zf-accent": "#60a5fa",
    "--zf-accent-hover": "#93c5fd",
    "--zf-accent-active": "#3b82f6",
    "--zf-accent-muted": "#1e3a5f",
    "--zf-accent-contrast": "#0c1e38",
    "--zf-focus-ring": "#60a5fa",
    "--zf-selection": "#1e3a5f",
    "--zf-hover": "#1a3a5c",
    "--zf-active": "#1e40af",
    "--zf-disabled": "#1a3a5c",
  }, "blueprint"),

  // ─── ALLOY ─── Premium neutral engineering workstation.
  // Silver, aluminium, slate, graphite. Subtle blue. Restrained depth.
  // Feels like precision equipment, not a dark website.
  alloy: createTheme({
    "--zf-surface-app": "#2e3238",
    "--zf-surface-panel": "#383d44",
    "--zf-surface-panel-raised": "#444a52",
    "--zf-surface-panel-sunken": "#242830",
    "--zf-surface-overlay": "#383d44cc",
    "--zf-surface-input": "#323840",
    "--zf-surface-glass": "rgba(38, 42, 48, 0.88)",
    "--zf-app-background": "linear-gradient(160deg, #282c32 0%, #2e3238 50%, #30343a 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(255, 255, 255, 0.05), transparent 40%)",
    "--zf-grid-line": "rgba(100, 116, 139, 0.06)",
    "--zf-shadow-overlay": "0 14px 42px rgba(0, 0, 0, 0.35)",
    "--zf-accent-glow": "0 0 20px rgba(100, 116, 139, 0.1)",
    "--zf-text-primary": "#e8eaed",
    "--zf-text-secondary": "#b0b8c4",
    "--zf-text-muted": "#8090a0",
    "--zf-text-disabled": "#5a6878",
    "--zf-text-inverse": "#2e3238",
    "--zf-border-subtle": "#3e444c",
    "--zf-border-default": "#525c68",
    "--zf-border-strong": "#7a8898",
    "--zf-border-focus": "#64748b",
    "--zf-accent": "#64748b",
    "--zf-accent-hover": "#94a3b8",
    "--zf-accent-active": "#475569",
    "--zf-accent-muted": "#1e293b",
    "--zf-accent-contrast": "#e8eaed",
    "--zf-focus-ring": "#64748b",
    "--zf-selection": "#1e293b",
    "--zf-hover": "#444a52",
    "--zf-active": "#1e293b",
    "--zf-disabled": "#3e444c",
  }, "alloy"),

  // ─── FIELD ─── Designed for workshop/site use.
  // Warm neutral canvas, high visibility, strong contrast.
  // Safety-inspired amber used semantically. Readable under imperfect lighting.
  field: createTheme({
    "--zf-surface-app": "#2d2820",
    "--zf-surface-panel": "#3a352c",
    "--zf-surface-panel-raised": "#48423a",
    "--zf-surface-panel-sunken": "#242018",
    "--zf-surface-overlay": "#3a352ccc",
    "--zf-surface-input": "#322e26",
    "--zf-surface-glass": "rgba(45, 40, 35, 0.9)",
    "--zf-app-background": "linear-gradient(160deg, #282420 0%, #2d2820 50%, #302a22 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(255, 255, 255, 0.05), transparent 38%)",
    "--zf-grid-line": "rgba(245, 158, 11, 0.05)",
    "--zf-shadow-overlay": "0 14px 42px rgba(0, 0, 0, 0.4)",
    "--zf-accent-glow": "0 0 24px rgba(245, 158, 11, 0.15)",
    "--zf-text-primary": "#f5f0e8",
    "--zf-text-secondary": "#c8c0b0",
    "--zf-text-muted": "#9a9080",
    "--zf-text-disabled": "#6a6050",
    "--zf-text-inverse": "#2d2820",
    "--zf-border-subtle": "#48423a",
    "--zf-border-default": "#605848",
    "--zf-border-strong": "#8a7e68",
    "--zf-border-focus": "#f59e0b",
    "--zf-accent": "#f59e0b",
    "--zf-accent-hover": "#fbbf24",
    "--zf-accent-active": "#d97706",
    "--zf-accent-muted": "#451a03",
    "--zf-accent-contrast": "#2d2820",
    "--zf-focus-ring": "#f59e0b",
    "--zf-selection": "#451a03",
    "--zf-hover": "#48423a",
    "--zf-active": "#451a03",
    "--zf-disabled": "#3a352c",
  }, "field"),

  // ─── AURORA ─── The expressive ZylForge environment.
  // Contemporary, energetic, sophisticated. Controlled cyan/violet/teal
  // gradient accents. Lighter surfaces mixed with dark structural areas.
  // Engineering application, not gaming dashboard.
  aurora: createTheme({
    "--zf-surface-app": "#16162e",
    "--zf-surface-panel": "#1e1e3a",
    "--zf-surface-panel-raised": "#282848",
    "--zf-surface-panel-sunken": "#101020",
    "--zf-surface-overlay": "#1e1e3acc",
    "--zf-surface-input": "#1a1a34",
    "--zf-surface-glass": "rgba(25, 25, 45, 0.85)",
    "--zf-app-background": "radial-gradient(circle at 20% -10%, rgba(34, 211, 238, 0.12), transparent 35%), radial-gradient(circle at 85% 5%, rgba(139, 92, 246, 0.1), transparent 30%), linear-gradient(160deg, #101020 0%, #16162e 50%, #1e1838 100%)",
    "--zf-panel-highlight": "linear-gradient(135deg, rgba(34, 211, 238, 0.05), transparent 35%, rgba(139, 92, 246, 0.03))",
    "--zf-grid-line": "rgba(34, 211, 238, 0.05)",
    "--zf-shadow-overlay": "0 18px 52px rgba(8, 4, 20, 0.5)",
    "--zf-accent-glow": "0 0 30px rgba(34, 211, 238, 0.2)",
    "--zf-text-primary": "#f0eeff",
    "--zf-text-secondary": "#c0bce0",
    "--zf-text-muted": "#8a86b0",
    "--zf-text-disabled": "#5a5680",
    "--zf-text-inverse": "#16162e",
    "--zf-border-subtle": "#282848",
    "--zf-border-default": "#3a3a60",
    "--zf-border-strong": "#5a5a88",
    "--zf-border-focus": "#22d3ee",
    "--zf-accent": "#22d3ee",
    "--zf-accent-hover": "#67e8f9",
    "--zf-accent-active": "#06b6d4",
    "--zf-accent-muted": "#164e63",
    "--zf-accent-contrast": "#16162e",
    "--zf-focus-ring": "#22d3ee",
    "--zf-selection": "#2a2060",
    "--zf-hover": "#282848",
    "--zf-active": "#2a2060",
    "--zf-disabled": "#282848",
  }, "aurora"),
};

export type ThemeMetadata = {
  label: string;
  shortLabel: string;
  description: string;
  preview: readonly [string, string, string];
};

export const THEME_METADATA: Record<ThemeId, ThemeMetadata> = {
  forge: {
    label: "Forge",
    shortLabel: "Forge",
    description: "Warm graphite and copper — professional engineering workstation",
    preview: ["#1e1e20", "#363639", "#d97706"],
  },
  precision: {
    label: "Precision Light",
    shortLabel: "Precision",
    description: "Clean daylight environment — high legibility for long sessions",
    preview: ["#f5f7fa", "#ffffff", "#2563eb"],
  },
  blueprint: {
    label: "Blueprint",
    shortLabel: "Blueprint",
    description: "Technical drawing-inspired — controlled blue and crisp white",
    preview: ["#0c1e38", "#1a3a5c", "#60a5fa"],
  },
  alloy: {
    label: "Alloy",
    shortLabel: "Alloy",
    description: "Premium neutral — silver, slate, and graphite precision",
    preview: ["#2e3238", "#444a52", "#64748b"],
  },
  field: {
    label: "Field",
    shortLabel: "Field",
    description: "Workshop-ready — high visibility, warm amber accents",
    preview: ["#2d2820", "#48423a", "#f59e0b"],
  },
  aurora: {
    label: "Aurora",
    shortLabel: "Aurora",
    description: "Expressive ZylForge — cyan, violet, and teal energy",
    preview: ["#16162e", "#282848", "#22d3ee"],
  },
};

export function isThemeId(value: string | null): value is ThemeId {
  return value !== null && (THEME_IDS as readonly string[]).includes(value);
}

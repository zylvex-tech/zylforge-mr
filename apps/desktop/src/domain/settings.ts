export type UnitSystem = "millimetres" | "inches";

export type LocalSettings = {
  unitSystem: UnitSystem;
  reducedMotion: boolean;
  startupRoute: "workbench" | "last-route";
};

export const DEFAULT_LOCAL_SETTINGS: LocalSettings = {
  unitSystem: "millimetres",
  reducedMotion: false,
  startupRoute: "workbench",
};

export const SETTINGS_STORAGE_KEY = "zf-local-settings";

export function parseLocalSettings(raw: string | null | undefined): LocalSettings {
  if (!raw) return { ...DEFAULT_LOCAL_SETTINGS };
  try {
    const value = JSON.parse(raw) as Partial<LocalSettings>;
    return {
      unitSystem: value.unitSystem === "inches" ? "inches" : DEFAULT_LOCAL_SETTINGS.unitSystem,
      reducedMotion: value.reducedMotion === true,
      startupRoute: value.startupRoute === "last-route" ? "last-route" : DEFAULT_LOCAL_SETTINGS.startupRoute,
    };
  } catch {
    return { ...DEFAULT_LOCAL_SETTINGS };
  }
}

export function serializeLocalSettings(settings: LocalSettings): string {
  return JSON.stringify(settings);
}

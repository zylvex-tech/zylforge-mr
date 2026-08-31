import { describe, expect, it } from "vitest";
import { DEFAULT_LOCAL_SETTINGS, parseLocalSettings, serializeLocalSettings } from "./settings";

describe("local settings", () => {
  it("uses safe defaults for missing or malformed data", () => {
    expect(parseLocalSettings(null)).toEqual(DEFAULT_LOCAL_SETTINGS);
    expect(parseLocalSettings("not-json")).toEqual(DEFAULT_LOCAL_SETTINGS);
    expect(parseLocalSettings(JSON.stringify({ unitSystem: "yards", reducedMotion: "yes" }))).toEqual(DEFAULT_LOCAL_SETTINGS);
  });

  it("round-trips supported preferences without accepting unknown values", () => {
    const settings = { unitSystem: "inches" as const, reducedMotion: true, startupRoute: "last-route" as const };
    expect(parseLocalSettings(serializeLocalSettings(settings))).toEqual(settings);
  });
});

import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRESENCE_POLICY,
  describeProfile,
  loadPresencePolicy,
  normalizePresencePolicy,
  presenceVerdict,
  savePresencePolicy,
  withProfile,
  type CloudPresencePolicy,
  type PolicyStorage,
} from "./presencePolicy";

function memoryStorage(initial: Record<string, string> = {}): PolicyStorage & {
  values: Record<string, string>;
} {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value;
    },
  };
}

const ON: CloudPresencePolicy = {
  profile: "standard",
  cloudPresence: true,
  allowViewportCapture: true,
  allowSectionCapture: true,
};

describe("presenceVerdict", () => {
  it("refuses everything by default because cloud presence starts off", () => {
    expect(DEFAULT_PRESENCE_POLICY.cloudPresence).toBe(false);
    const verdict = presenceVerdict(DEFAULT_PRESENCE_POLICY, "viewport");
    expect(verdict.allowed).toBe(false);
    if (!verdict.allowed) expect(verdict.code).toBe("CLOUD_PRESENCE_OFF");
  });

  it("allows a section only when cloud presence is on", () => {
    expect(presenceVerdict(ON, "section")).toEqual({ allowed: true });
  });

  it("air-gapped profile refuses even with every switch on", () => {
    const policy: CloudPresencePolicy = { ...ON, profile: "air_gapped" };
    // normalize is what the store and storage path apply
    const normalized = normalizePresencePolicy(policy);
    for (const kind of ["viewport", "section"] as const) {
      const verdict = presenceVerdict(normalized, kind);
      expect(verdict.allowed).toBe(false);
      if (!verdict.allowed) expect(verdict.code).toBe("AIR_GAPPED_PROFILE");
    }
  });

  it("honours the per-surface switches", () => {
    const policy: CloudPresencePolicy = { ...ON, allowViewportCapture: false };
    const viewport = presenceVerdict(policy, "viewport");
    expect(viewport.allowed).toBe(false);
    if (!viewport.allowed) expect(viewport.code).toBe("VIEWPORT_CAPTURE_OFF");
    expect(presenceVerdict(policy, "section")).toEqual({ allowed: true });

    const noSection: CloudPresencePolicy = { ...ON, allowSectionCapture: false };
    const section = presenceVerdict(noSection, "section");
    expect(section.allowed).toBe(false);
    if (!section.allowed) expect(section.code).toBe("SECTION_CAPTURE_OFF");
  });

  it("explains the profile in one line", () => {
    expect(describeProfile("air_gapped")).toMatch(/no captures/i);
    expect(describeProfile("institution")).toMatch(/administrator/i);
    expect(describeProfile("standard")).toMatch(/master switch/i);
  });
});

describe("normalizePresencePolicy", () => {
  it("degrades corrupt and partial data to safe defaults", () => {
    expect(normalizePresencePolicy("not json")).toEqual(DEFAULT_PRESENCE_POLICY);
    expect(normalizePresencePolicy(null)).toEqual(DEFAULT_PRESENCE_POLICY);
    expect(normalizePresencePolicy({ profile: "air_gapped" })).toEqual({
      profile: "air_gapped",
      cloudPresence: false,
      allowViewportCapture: true,
      allowSectionCapture: true,
    });
    expect(normalizePresencePolicy({ profile: "nonsense", cloudPresence: "yes" })).toEqual(
      DEFAULT_PRESENCE_POLICY,
    );
  });

  it("never reads an air-gapped policy as cloud-enabled", () => {
    const parsed = normalizePresencePolicy({ profile: "air_gapped", cloudPresence: true });
    expect(parsed.cloudPresence).toBe(false);
  });
});

describe("withProfile", () => {
  it("clears cloud presence when entering air-gapped", () => {
    const next = withProfile(ON, "air_gapped");
    expect(next.cloudPresence).toBe(false);
    expect(presenceVerdict(next, "section").allowed).toBe(false);
  });

  it("does not silently restore cloud presence when leaving air-gapped", () => {
    const gapped = withProfile(ON, "air_gapped");
    const back = withProfile(gapped, "standard");
    expect(back.cloudPresence).toBe(false);
  });
});

describe("persistence", () => {
  it("round trips through storage", () => {
    const storage = memoryStorage();
    savePresencePolicy(ON, storage);
    expect(loadPresencePolicy(storage)).toEqual(ON);
  });

  it("reads unreadable storage as the default policy", () => {
    const storage = memoryStorage({ "zylforge.presence.policy": "{broken" });
    expect(loadPresencePolicy(storage)).toEqual(DEFAULT_PRESENCE_POLICY);
    expect(loadPresencePolicy(null)).toEqual(DEFAULT_PRESENCE_POLICY);
  });
});

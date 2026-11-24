// Cloud presence policy — the single gate for anything that would take
// workspace pixels off this machine.
//
// The copilot can only discuss a part, drawing or section it has been shown.
// Showing it means capturing the local render and attaching that PNG to a
// provider request, which is a data-egress decision, not a UI preference. So
// the decision lives here, in one place, and every capture path asks it:
//
//   * `air_gapped` is absolute: no capture is allowed, whatever the switches
//     say, because nothing may leave an air-gapped workspace.
//   * `cloudPresence` is the master switch and defaults to OFF, so a fresh
//     install never sends pixels anywhere.
//   * the per-surface switches let an institution allow a section drawing
//     while keeping the 3D viewport (which may show the whole assembly) local.
//
// A policy is persisted, but every read is defensive: a corrupt or partial
// stored value degrades to the defaults (off) rather than to a permissive
// guess. Switching to `air_gapped` also clears `cloudPresence`; switching
// back does NOT restore it — an operator must re-enable it deliberately.

import { create } from "zustand";

export type PresenceProfile = "standard" | "institution" | "air_gapped";

/** The two kinds of workspace surface the copilot can be shown. */
export type VisionKind = "viewport" | "section";

export type PresenceRefusalCode =
  | "AIR_GAPPED_PROFILE"
  | "CLOUD_PRESENCE_OFF"
  | "VIEWPORT_CAPTURE_OFF"
  | "SECTION_CAPTURE_OFF";

export type CloudPresencePolicy = {
  profile: PresenceProfile;
  /** Master switch. OFF means no workspace image may be attached at all. */
  cloudPresence: boolean;
  allowViewportCapture: boolean;
  allowSectionCapture: boolean;
};

export type PresenceVerdict =
  | { allowed: true }
  | { allowed: false; code: PresenceRefusalCode; reason: string };

export const PRESENCE_STORAGE_KEY = "zylforge.presence.policy";

export const DEFAULT_PRESENCE_POLICY: CloudPresencePolicy = {
  profile: "standard",
  cloudPresence: false,
  allowViewportCapture: true,
  allowSectionCapture: true,
};

export function isPresenceProfile(value: unknown): value is PresenceProfile {
  return value === "standard" || value === "institution" || value === "air_gapped";
}

/**
 * Coerce stored or partial data into a complete policy. Anything unrecognised
 * falls back to the safe default for that field; an air-gapped profile always
 * comes back with cloud presence off.
 */
export function normalizePresencePolicy(raw: unknown): CloudPresencePolicy {
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return { ...DEFAULT_PRESENCE_POLICY };
    }
  }
  if (!value || typeof value !== "object") return { ...DEFAULT_PRESENCE_POLICY };
  const item = value as Record<string, unknown>;
  const profile = isPresenceProfile(item.profile) ? item.profile : DEFAULT_PRESENCE_POLICY.profile;
  const bool = (candidate: unknown, fallback: boolean): boolean =>
    typeof candidate === "boolean" ? candidate : fallback;
  return {
    profile,
    // An air-gapped workspace cannot hold a cloud presence switch in the ON
    // position, even if the stored file says it does.
    cloudPresence: profile === "air_gapped" ? false : bool(item.cloudPresence, false),
    allowViewportCapture: bool(
      item.allowViewportCapture,
      DEFAULT_PRESENCE_POLICY.allowViewportCapture,
    ),
    allowSectionCapture: bool(
      item.allowSectionCapture,
      DEFAULT_PRESENCE_POLICY.allowSectionCapture,
    ),
  };
}

/**
 * The one question every capture path asks. Reasons are written for an engineer
 * reading a disabled button, so they name the switch to change.
 */
export function presenceVerdict(
  policy: CloudPresencePolicy,
  kind: VisionKind,
): PresenceVerdict {
  if (policy.profile === "air_gapped") {
    return {
      allowed: false,
      code: "AIR_GAPPED_PROFILE",
      reason:
        "Air-gapped profile: workspace captures never leave this machine, so the copilot cannot be shown one.",
    };
  }
  if (!policy.cloudPresence) {
    return {
      allowed: false,
      code: "CLOUD_PRESENCE_OFF",
      reason:
        "Cloud presence is off: the copilot cannot be shown a workspace capture. Turn it on in the AI panel if this workspace allows it.",
    };
  }
  if (kind === "viewport" && !policy.allowViewportCapture) {
    return {
      allowed: false,
      code: "VIEWPORT_CAPTURE_OFF",
      reason: "Viewport captures are disabled by this workspace's presence policy.",
    };
  }
  if (kind === "section" && !policy.allowSectionCapture) {
    return {
      allowed: false,
      code: "SECTION_CAPTURE_OFF",
      reason: "Section captures are disabled by this workspace's presence policy.",
    };
  }
  return { allowed: true };
}

/** One-line description of what a profile permits, for the settings surface. */
export function describeProfile(profile: PresenceProfile): string {
  switch (profile) {
    case "air_gapped":
      return "Air-gapped: no captures, no cloud presence. The copilot works from text and kernel facts only.";
    case "institution":
      return "Institution: captures stay off unless an administrator enables them for this workspace.";
    default:
      return "Standard: the master switch decides; captures are otherwise allowed.";
  }
}

/**
 * Move to a profile without ever silently widening access. Reaching
 * `air_gapped` clears cloud presence; leaving it does not restore it.
 */
export function withProfile(
  policy: CloudPresencePolicy,
  profile: PresenceProfile,
): CloudPresencePolicy {
  return normalizePresencePolicy({
    ...policy,
    profile,
    cloudPresence: profile === "air_gapped" ? false : policy.cloudPresence,
  });
}

export type PolicyStorage = Pick<Storage, "getItem" | "setItem">;

function defaultStorage(): PolicyStorage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadPresencePolicy(storage: PolicyStorage | null = defaultStorage()): CloudPresencePolicy {
  if (!storage) return { ...DEFAULT_PRESENCE_POLICY };
  try {
    return normalizePresencePolicy(storage.getItem(PRESENCE_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_PRESENCE_POLICY };
  }
}

export function savePresencePolicy(
  policy: CloudPresencePolicy,
  storage: PolicyStorage | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PRESENCE_STORAGE_KEY, JSON.stringify(normalizePresencePolicy(policy)));
  } catch {
    // A full or unavailable store must not take the app down; the in-memory
    // policy still governs this session.
  }
}

type PresenceState = {
  policy: CloudPresencePolicy;
  setPolicy: (policy: CloudPresencePolicy) => void;
  setProfile: (profile: PresenceProfile) => void;
  reset: () => void;
};

export const usePresencePolicyStore = create<PresenceState>((set, get) => ({
  policy: loadPresencePolicy(),
  setPolicy: (policy) => {
    const next = normalizePresencePolicy(policy);
    savePresencePolicy(next);
    set({ policy: next });
  },
  setProfile: (profile) => {
    const next = withProfile(get().policy, profile);
    savePresencePolicy(next);
    set({ policy: next });
  },
  reset: () => {
    const next = { ...DEFAULT_PRESENCE_POLICY };
    savePresencePolicy(next);
    set({ policy: next });
  },
}));

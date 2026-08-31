import { afterEach, describe, expect, it } from "vitest";
import {
  EXPERIENCE_OPTIONS,
  FIRST_INTERACTION_STORAGE_KEY,
  INTENTS,
  INTENT_OPTIONS,
  ORGANISATION_CONTEXTS,
  ORGANISATION_OPTIONS,
  ROLE_OPTIONS,
  WORKSPACE_OPTIONS,
  WORKSPACE_TYPES,
  type FirstInteractionRecord,
  clearFirstInteractionRecord,
  createFirstInteractionState,
  organisationContextToInstitutionalContext,
  readFirstInteractionRecord,
  resolveDestination,
  roleIdToUserRole,
  writeFirstInteractionRecord,
} from "./firstInteraction";

afterEach(() => {
  localStorage.clear();
});

function record(overrides: Partial<FirstInteractionRecord>): FirstInteractionRecord {
  return { ...createFirstInteractionState(), ...overrides };
}

describe("Adaptive First Interaction domain", () => {
  it("defines an approachable intent vocabulary without engineering prerequisites", () => {
    expect(INTENTS).toEqual([
      "learn",
      "design",
      "engineer",
      "analyse",
      "manufacture",
      "research",
      "teach",
      "manage",
      "explore",
      "other",
    ]);
  });

  it("offers exactly three experience levels with no implied superiority", () => {
    expect(EXPERIENCE_OPTIONS.map((o) => o.id)).toEqual(["guided", "professional", "expert"]);
  });

  it("treats role as a context descriptor, not an authorization grant", () => {
    const roles = ROLE_OPTIONS.map((o) => o.id);
    // None of designer/researcher/technician/manager/other/guest map to a
    // persisted RoleContext role — they carry no authorization meaning.
    expect(roles).toContain("designer");
    expect(roleIdToUserRole("designer")).toBeNull();
    expect(roleIdToUserRole("researcher")).toBeNull();
    expect(roleIdToUserRole("technician")).toBeNull();
    expect(roleIdToUserRole("manager")).toBeNull();
    expect(roleIdToUserRole("guest")).toBeNull();
  });

  it("maps only the four authorization-relevant roles into RoleContext", () => {
    expect(roleIdToUserRole("student")).toBe("student");
    expect(roleIdToUserRole("lecturer")).toBe("instructor");
    expect(roleIdToUserRole("engineer")).toBe("engineer");
    expect(roleIdToUserRole("administrator")).toBe("administrator");
  });

  it("keeps organisation as a coarse context, not an institution identity", () => {
    expect(ORGANISATION_CONTEXTS).toEqual([
      "personal",
      "education",
      "research",
      "enterprise",
      "government",
      "defence_aerospace",
    ]);
    expect(ORGANISATION_OPTIONS.map((o) => o.id)).toEqual(ORGANISATION_CONTEXTS);
  });

  it("passes every organisation context through as an institutional context", () => {
    for (const context of ORGANISATION_CONTEXTS) {
      expect(organisationContextToInstitutionalContext(context)).toBe(context);
    }
  });

  it("keeps workspace types independent of organisation types", () => {
    expect(WORKSPACE_TYPES).toEqual([
      "personal",
      "engineering",
      "learning",
      "research",
      "team",
      "institutional",
    ]);
    expect(WORKSPACE_OPTIONS.map((o) => o.id)).toEqual(WORKSPACE_TYPES);
  });

  it("routes guest exploration to a guided workspace without blocking on auth", () => {
    const result = resolveDestination(
      record({ intent: "explore", role: "guest", organisationContext: null, workspaceType: "personal" }),
    );
    expect(result.route).toBe("/app/workspace");
    expect(result.resultKind).toBe("guided-workspace");
  });

  it("routes a student to the learning workspace", () => {
    const result = resolveDestination(
      record({ intent: "learn", role: "student", organisationContext: "education", workspaceType: "learning" }),
    );
    expect(result.resultKind).toBe("learning-workspace");
    expect(result.route).toBe("/app/education/student");
  });

  it("routes a lecturer / teach intent to the teaching workspace", () => {
    const result = resolveDestination(
      record({ intent: "teach", role: "lecturer", organisationContext: "education", workspaceType: "institutional" }),
    );
    expect(result.resultKind).toBe("teaching-workspace");
    expect(result.route).toBe("/app/education/lecturer");
  });

  it("routes an expert engineer to the Engineering Command Center", () => {
    const result = resolveDestination(
      record({ intent: "engineer", experience: "expert", role: "engineer", organisationContext: "enterprise", workspaceType: "engineering" }),
    );
    expect(result.resultKind).toBe("command-center");
    expect(result.route).toBe("/app/engineering");
  });

  it("routes a professional engineer to the engineering workspace (not command center)", () => {
    const result = resolveDestination(
      record({ intent: "design", experience: "professional", role: "engineer", organisationContext: "enterprise", workspaceType: "engineering" }),
    );
    expect(result.resultKind).toBe("engineering-workspace");
    expect(result.route).toBe("/app/engineering");
  });

  it("routes research context/intent to the research workspace", () => {
    const result = resolveDestination(
      record({ intent: "research", experience: "professional", role: "researcher", organisationContext: "research", workspaceType: "research" }),
    );
    expect(result.resultKind).toBe("research-workspace");
  });

  it("routes management intent to the institution surface", () => {
    const result = resolveDestination(
      record({ intent: "manage", experience: "professional", role: "manager", organisationContext: "enterprise", workspaceType: "institutional" }),
    );
    expect(result.resultKind).toBe("institution");
    expect(result.route).toBe("/app/institution");
  });

  it("defaults to a guided workspace for unknown/new users", () => {
    const result = resolveDestination(record({ intent: "other", experience: "guided", role: "other", organisationContext: "personal", workspaceType: "personal" }));
    expect(result.resultKind).toBe("guided-workspace");
  });

  it("persists and restores the discovery record across reload", () => {
    writeFirstInteractionRecord(
      record({ intent: "design", experience: "professional", role: "engineer", organisationContext: "enterprise", workspaceType: "engineering", completed: true }),
    );

    const restored = readFirstInteractionRecord();
    expect(restored?.intent).toBe("design");
    expect(restored?.experience).toBe("professional");
    expect(restored?.role).toBe("engineer");
    expect(restored?.organisationContext).toBe("enterprise");
    expect(restored?.workspaceType).toBe("engineering");
    expect(restored?.completed).toBe(true);
  });

  it("rejects malformed persisted records gracefully", () => {
    localStorage.setItem(FIRST_INTERACTION_STORAGE_KEY, "not-json");
    expect(readFirstInteractionRecord()).toBeNull();
  });

  it("clears the discovery record", () => {
    writeFirstInteractionRecord(record({ intent: "design" }));
    clearFirstInteractionRecord();
    expect(readFirstInteractionRecord()).toBeNull();
  });

  it("never writes a theme field into the discovery record", () => {
    const state = createFirstInteractionState();
    expect(state).not.toHaveProperty("theme");
    expect(INTENT_OPTIONS.every((o) => o.id !== "theme")).toBe(true);
  });
});
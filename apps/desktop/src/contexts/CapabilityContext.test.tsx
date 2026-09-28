import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import * as capabilityModule from "./CapabilityContext";
import {
  CapabilityProvider,
  setPermissionsByRole,
  useCapability,
  type CapabilityContextType,
} from "./CapabilityContext";

// Phase 1 honesty pass: the `useCan*` hooks hard-coded `true`/`false` while
// pretending to evaluate permissions ("Placeholder" returns). They had zero
// consumers; wiring one as authorization would have shipped a lie. They are
// gone, and the remaining API must behave honestly: default-deny for unknown
// workspaces/capabilities, role → defaults (not enforcement).
describe("CapabilityContext — honesty contract", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("does not export the removed hard-coded useCan* placeholder hooks", () => {
    for (const hook of ["useCanCreateProjects", "useCanEditProjects", "useCanDeleteProjects", "useCanRunValidation"]) {
      expect(hook in capabilityModule, `${hook} must stay removed (hard-coded placeholder)`).toBe(false);
    }
  });

  it("maps roles to capability defaults; unknown roles fall back to guest (most restrictive)", () => {
    const member = setPermissionsByRole("member");
    expect(member.canCreateProjects).toBe(true);
    expect(member.canDeleteProjects).toBe(false);

    const unknown = setPermissionsByRole("definitely-not-a-role");
    const guest = setPermissionsByRole("guest");
    expect(unknown).toEqual(guest);
    expect(unknown.canCreateProjects).toBe(false);
    expect(unknown.canExportData).toBe(false);
    // Guest still allows validation — the documented guest default.
    expect(unknown.canRunValidation).toBe(true);
  });

  it("default-denies queries for unknown workspaces and capabilities", () => {
    let ctx: CapabilityContextType | null = null;
    function Capture() {
      ctx = useCapability();
      return null;
    }
    render(
      <CapabilityProvider>
        <Capture />
      </CapabilityProvider>,
    );
    expect(ctx).toBeTruthy();
    const captured = ctx as unknown as CapabilityContextType;

    // Unknown workspace → false until permissions are explicitly set.
    expect(captured.hasWorkspacePermission("ws-unset", "canCreateProjects")).toBe(false);
    expect(captured.getWorkspacePermissions("ws-unset")).toBeNull();
    // No capability was ever granted → deny.
    expect(captured.hasCapability("projects", "delete")).toBe(false);

    // Explicitly set a role's defaults → only those permissions answer true.
    // (`ctx` is re-read after the update — it is reassigned on every render,
    // while `captured` would hold the stale first-render closure.)
    act(() => {
      (ctx as unknown as CapabilityContextType).setWorkspacePermissions("ws-1", setPermissionsByRole("member"));
    });
    const updated = ctx as unknown as CapabilityContextType;
    expect(updated.hasWorkspacePermission("ws-1", "canCreateProjects")).toBe(true);
    expect(updated.hasWorkspacePermission("ws-1", "canDeleteProjects")).toBe(false);
    expect(updated.getWorkspacePermissions("ws-1")).toEqual(setPermissionsByRole("member"));
  });
});

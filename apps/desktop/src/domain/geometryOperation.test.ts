import { describe, expect, it } from "vitest";
import { provenanceFromExecution } from "../services/ipcGeometryService";
import type { GeometryExecutionResult } from "./geometryTypes";
import {
  approvedOperation,
  currentPlan,
  exportableOperation,
  initialOperationState,
  isOperationBusy,
  operationReducer,
  operationStepFilename,
  parseOperationPlan,
  planAwaitingApproval,
  type OperationPlan,
  type OperationState,
} from "./geometryOperation";

const VALID_PLAN_JSON = JSON.stringify({
  plan_id: "plan-123",
  operation: { op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 },
  summary: "Create an axis-aligned box, 100×50×20 mm (origin-anchored).",
  provenance: "Dimensions parsed deterministically from the request text by the kernel planner.",
  request: "create a 100x50x20 box",
  source_intent_hash: "a".repeat(64),
  geometry_params_hash: "b".repeat(64),
  approval_token: {
    plan_id: "plan-123",
    source_intent_hash: "a".repeat(64),
    geometry_params_hash: "b".repeat(64),
    timestamp: 1000,
    expiration: 1900,
    signature: "c".repeat(64),
  },
});

const PLAN: OperationPlan = parseOperationPlan(VALID_PLAN_JSON);

describe("parseOperationPlan", () => {
  it("parses a well-formed backend plan", () => {
    const plan = parseOperationPlan(VALID_PLAN_JSON);
    expect(plan.operation).toEqual({ op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 });
    expect(plan.summary).toContain("100×50×20");
    expect(plan.provenance.toLowerCase()).toContain("deterministic");
    expect(plan.request).toBe("create a 100x50x20 box");
    expect(plan.plan_id).toBe("plan-123");
    expect(plan.approval_token?.signature).toHaveLength(64);
  });

  it("rejects a non-JSON payload", () => {
    expect(() => parseOperationPlan("not json")).toThrow("invalid plan response");
  });

  it("rejects an unknown operation type (no silent coercion to a box)", () => {
    const raw = JSON.stringify({
      operation: { op: "create_sphere", radius_mm: 20 },
      summary: "s",
      provenance: "p",
      request: "r",
    });
    expect(() => parseOperationPlan(raw)).toThrow("invalid plan response");
  });

  it("rejects non-positive or non-finite dimensions", () => {
    for (const bad of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const raw = JSON.stringify({
        operation: { op: "create_box", dx_mm: bad, dy_mm: 50, dz_mm: 20 },
        summary: "s",
        provenance: "p",
        request: "r",
      });
      expect(() => parseOperationPlan(raw), `dx=${bad}`).toThrow("invalid plan response");
    }
  });

  it("rejects a plan missing the provenance or summary", () => {
    const raw = JSON.stringify({
      operation: { op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 },
      request: "r",
    });
    expect(() => parseOperationPlan(raw)).toThrow("invalid plan response");
  });

  it("accepts a Stage-A plan with no approval token (planning never authorizes)", () => {
    const raw = JSON.stringify({
      plan_id: "plan-123",
      operation: { op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 },
      summary: "s",
      provenance: "p",
      request: "r",
      source_intent_hash: "a".repeat(64),
      geometry_params_hash: "b".repeat(64),
      approval_token: null,
    });
    const plan = parseOperationPlan(raw);
    expect(plan.approval_token).toBeNull();
    // An unapproved plan must not be treated as executable by the service layer.
    expect(() =>
      provenanceFromExecution({
        plan,
        executionMs: 1,
        shape: {} as GeometryExecutionResult["shape"],
      }),
    ).toThrow(/no native authorization/);
  });

  it("rejects a token whose signed claims are not bound to the plan", () => {
    const parsed = JSON.parse(VALID_PLAN_JSON);
    parsed.approval_token.plan_id = "other-plan";
    expect(() => parseOperationPlan(JSON.stringify(parsed))).toThrow("invalid plan response");
  });
});

describe("operationStepFilename", () => {
  it("names integer millimetre boxes cleanly", () => {
    expect(operationStepFilename({ op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 })).toBe(
      "box_100x50x20mm.step",
    );
  });

  it("keeps one decimal for non-integer dimensions without introducing a dot", () => {
    expect(operationStepFilename({ op: "create_box", dx_mm: 25.4, dy_mm: 25.4, dz_mm: 25.4 })).toBe(
      "box_25_4x25_4x25_4mm.step",
    );
  });
});

describe("operationReducer — the approval gate (§12/§14)", () => {
  it("starts idle", () => {
    expect(initialOperationState).toEqual({ status: "idle" });
  });

  it("cannot build without first planning AND approving", () => {
    // approve from idle is a no-op — there is no plan to build.
    expect(operationReducer(initialOperationState, { type: "approved" })).toEqual({ status: "idle" });
    // buildSucceeded from idle is a no-op — nothing was ever approved.
    expect(operationReducer(initialOperationState, { type: "buildSucceeded" })).toEqual({
      status: "idle",
    });
  });

  it("walks the full happy path: plan → planned → approve → building → built", () => {
    let s: OperationState = initialOperationState;
    s = operationReducer(s, { type: "planRequested" });
    expect(s.status).toBe("planning");
    s = operationReducer(s, { type: "planSucceeded", plan: PLAN });
    expect(s.status).toBe("planned");
    // The plan is presented for approval, and NOT yet approved for build.
    expect(planAwaitingApproval(s)).toEqual(PLAN);
    expect(approvedOperation(s)).toBeNull();

    s = operationReducer(s, { type: "approved" });
    expect(s.status).toBe("building");
    // Only now is the operation released to the kernel — and it is exactly the
    // approved plan's operation, nothing re-derived.
    expect(approvedOperation(s)).toEqual(PLAN);
    expect(planAwaitingApproval(s)).toBeNull();

    s = operationReducer(s, { type: "buildSucceeded" });
    expect(s.status).toBe("built");
  });

  it("only advances to building from the planned state", () => {
    const planning: OperationState = { status: "planning" };
    // approve while still planning must not jump to building.
    expect(operationReducer(planning, { type: "approved" })).toEqual(planning);
  });

  it("surfaces a planning failure honestly without a fallback plan", () => {
    let s: OperationState = operationReducer(initialOperationState, { type: "planRequested" });
    s = operationReducer(s, { type: "planFailed", error: "PLAN_UNSUPPORTED_OPERATION" });
    expect(s).toEqual({ status: "planFailed", error: "PLAN_UNSUPPORTED_OPERATION" });
    // No plan is available to approve or build.
    expect(planAwaitingApproval(s)).toBeNull();
    expect(approvedOperation(s)).toBeNull();
  });

  it("records a build failure while retaining the approved plan", () => {
    let s: OperationState = { status: "building", plan: PLAN };
    s = operationReducer(s, { type: "buildFailed", error: "kernel error" });
    expect(s.status).toBe("buildFailed");
    expect(exportableOperation(s)).toBeNull();
  });

  it("ignores a new plan request while a call is in flight", () => {
    const planning: OperationState = { status: "planning" };
    expect(operationReducer(planning, { type: "planRequested" })).toEqual(planning);
    const building: OperationState = { status: "building", plan: PLAN };
    expect(operationReducer(building, { type: "planRequested" })).toEqual(building);
    expect(isOperationBusy(planning)).toBe(true);
    expect(isOperationBusy(building)).toBe(true);
    expect(isOperationBusy({ status: "planned", plan: PLAN })).toBe(false);
  });

  it("reset returns to idle from any state", () => {
    expect(operationReducer({ status: "built", plan: PLAN }, { type: "reset" })).toEqual({
      status: "idle",
    });
  });

  it("makes a concrete plan exportable only after it has been built", () => {
    expect(exportableOperation(initialOperationState)).toBeNull();
    expect(exportableOperation({ status: "planning" })).toBeNull();
    expect(exportableOperation({ status: "planned", plan: PLAN })).toBeNull();
    expect(exportableOperation({ status: "built", plan: PLAN })).toEqual(PLAN);
  });

  it("exposes the current plan for display from planned through built/failed, but not while idle/planning/planFailed", () => {
    expect(currentPlan(initialOperationState)).toBeNull();
    expect(currentPlan({ status: "planning" })).toBeNull();
    expect(currentPlan({ status: "planFailed", error: "e" })).toBeNull();
    expect(currentPlan({ status: "planned", plan: PLAN })).toEqual(PLAN);
    expect(currentPlan({ status: "building", plan: PLAN })).toEqual(PLAN);
    expect(currentPlan({ status: "built", plan: PLAN })).toEqual(PLAN);
    expect(currentPlan({ status: "buildFailed", plan: PLAN, error: "e" })).toEqual(PLAN);
  });
});

// ---------------------------------------------------------------------------
// Wave I-2.2: the deterministic planner also produces cylinders and
// translations — the frontend contract must accept exactly what the kernel
// executes (the filming session found cylinder plans rejected as
// "invalid plan response" because this contract was box-only).
// ---------------------------------------------------------------------------

function planJsonFor(operation: unknown): string {
  return JSON.stringify({
    plan_id: "plan-cyl",
    operation,
    summary: "s",
    provenance: "parsed deterministically",
    request: "cylinder radius 10 height 30",
    source_intent_hash: "a".repeat(64),
    geometry_params_hash: "b".repeat(64),
    approval_token: {
      plan_id: "plan-cyl",
      source_intent_hash: "a".repeat(64),
      geometry_params_hash: "b".repeat(64),
      timestamp: 1000,
      expiration: 1900,
      signature: "c".repeat(64),
    },
  });
}

describe("parseOperationPlan — cylinder and translate (I-2.2)", () => {
  it("parses a create_cylinder plan the kernel executes", () => {
    const plan = parseOperationPlan(
      planJsonFor({ op: "create_cylinder", r_mm: 10, h_mm: 30 }),
    );
    expect(plan.operation).toEqual({ op: "create_cylinder", r_mm: 10, h_mm: 30 });
    expect(plan.approval_token?.plan_id).toBe("plan-cyl");
  });

  it("parses a translate_active plan (signed components allowed)", () => {
    const plan = parseOperationPlan(
      planJsonFor({ op: "translate_active", dx_mm: 0, dy_mm: -12.5, dz_mm: 40 }),
    );
    expect(plan.operation).toEqual({
      op: "translate_active",
      dx_mm: 0,
      dy_mm: -12.5,
      dz_mm: 40,
    });
  });

  it("rejects a zero-vector translation (degenerate)", () => {
    expect(() =>
      parseOperationPlan(
        planJsonFor({ op: "translate_active", dx_mm: 0, dy_mm: 0, dz_mm: 0 }),
      ),
    ).toThrow("invalid plan response");
  });

  it("rejects a non-positive cylinder radius or height", () => {
    for (const bad of [
      { op: "create_cylinder", r_mm: 0, h_mm: 30 },
      { op: "create_cylinder", r_mm: 10, h_mm: -30 },
      { op: "create_cylinder", r_mm: Number.NaN, h_mm: 30 },
    ]) {
      expect(() => parseOperationPlan(planJsonFor(bad)), JSON.stringify(bad)).toThrow(
        "invalid plan response",
      );
    }
  });

  it("filenames follow the operation", () => {
    expect(
      operationStepFilename({ op: "create_cylinder", r_mm: 10, h_mm: 30 }),
    ).toBe("cylinder_r10_h30mm.step");
    expect(
      operationStepFilename({ op: "translate_active", dx_mm: 5, dy_mm: 0, dz_mm: -2.5 }),
    ).toBe("translated_5_0_-2_5mm.step");
    expect(
      operationStepFilename({ op: "create_box", dx_mm: 100, dy_mm: 50, dz_mm: 20 }),
    ).toBe("box_100x50x20mm.step");
  });
});

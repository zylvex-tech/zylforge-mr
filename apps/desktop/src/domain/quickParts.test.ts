import { describe, expect, it, vi } from "vitest";
import {
  QUICK_PART_RECIPES,
  QuickPartError,
  buildQuickPart,
  stepReferences,
  rewriteFeatureRefs,
  validateRecipe,
  type InvokeFn,
} from "./quickParts";
import { rectangleProfile } from "./modelling";

/** A minimal ShapeResult the contract parser accepts. */
function fakeShape(volumeMm3: number): string {
  return JSON.stringify({
    source_file: "quick-part",
    volume_mm3: volumeMm3,
    area_mm2: 1000,
    center_mm: [0, 0, 0],
    bounding_box_mm: [0, 0, 0, 10, 10, 10],
    is_valid: true,
    is_watertight: true,
    face_count: 6,
    edge_count: 1,
    faces: [],
    edges: [
      {
        id: 1,
        start_mm: [0, 0, 0],
        end_mm: [1, 0, 0],
        is_closed: false,
        length_mm: 1,
        polyline_mm: [
          [0, 0, 0],
          [1, 0, 0],
        ],
      },
    ],
    mesh: {
      schema_version: 1,
      vertices: [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      normals: [
        [0, 0, 1],
        [0, 0, 1],
        [0, 0, 1],
      ],
      indices: [0, 1, 2],
      face_ids: [1],
      edges: [{ id: 1, points_mm: [[0, 0, 0], [1, 0, 0]] }],
      bounds_mm: [0, 0, 0, 1, 1, 1],
    },
    topology: { schema_version: 1 },
  });
}

describe("quick part recipes", () => {
  it("every built-in recipe is structurally valid", () => {
    for (const recipe of QUICK_PART_RECIPES) {
      expect(validateRecipe(recipe), recipe.id).toEqual([]);
    }
  });

  it("recipe ids are unique and non-empty", () => {
    const ids = QUICK_PART_RECIPES.map((recipe) => recipe.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });

  it("cuts, booleans and holes always follow the feature they consume", () => {
    for (const recipe of QUICK_PART_RECIPES) {
      const seen = new Set<string>();
      recipe.steps.forEach((step, index) => {
        for (const ref of stepReferences(step)) {
          expect(seen.has(ref), `${recipe.id} step ${index + 1} references ${ref} too early`).toBe(true);
        }
        seen.add(step.feature);
      });
    }
  });

  it("union chains reference real features and every multi-body part joins back into one", () => {
    const byId = new Map(QUICK_PART_RECIPES.map((recipe) => [recipe.id, recipe]));
    // Parts that create separate bodies must end with a union of them.
    expect(byId.get("flange")?.steps.some((s) => s.operation.op === "boolean_active")).toBe(true);
    expect(byId.get("stepped-shaft")?.steps.some((s) => s.operation.op === "boolean_active")).toBe(true);
    expect(byId.get("corner-bracket")?.steps.filter((s) => s.operation.op === "boolean_active").length).toBe(2);
  });
});

describe("buildQuickPart", () => {
  const recipe = QUICK_PART_RECIPES.find((r) => r.id === "bearing-block")!;

  function recordingInvoke(): { invoke: InvokeFn; calls: Array<{ cmd: string; args?: Record<string, unknown> }> } {
    const calls: Array<{ cmd: string; args?: Record<string, unknown> }> = [];
    const invoke = vi.fn(async (cmd: string, args?: Record<string, unknown>): Promise<unknown> => {
      calls.push({ cmd, args });
      if (cmd === "submission_model_document") return "{}";
      if (cmd === "regenerate_native_model") return fakeShape(1234.5);
      return {};
    }) as unknown as InvokeFn;
    return { invoke, calls };
  }

  it("authors every step as a HumanAuthored feature, then replays the model", async () => {
    const { invoke, calls } = recordingInvoke();
    const result = await buildQuickPart(invoke, recipe);

    expect(calls[0].cmd).toBe("undo_snapshot");
    expect(calls[0].args?.description).toBe(`Quick Part: ${recipe.name}`);

    const authorCalls = calls.filter((c) => c.cmd === "author_model_feature");
    expect(authorCalls).toHaveLength(recipe.steps.length);
    authorCalls.forEach((call, index) => {
      const request = call.args?.request as Record<string, unknown>;
      expect(request.feature_id).toBe(result.featureIds[index]);
      // The kernel only knows the per-run ids, so the authored operation must
      // carry the REWRITTEN references, never the recipe-local names.
      const resolve = (name: string) =>
        result.featureIds[recipe.steps.findIndex((step) => step.feature === name)];
      expect(request.operation).toEqual(rewriteFeatureRefs(recipe.steps[index].operation, resolve));
      expect(request.ai_proposed).toBe(false);
      expect(request.student_modified).toBe(false);
    });

    expect(calls[calls.length - 2]?.cmd).toBe("submission_model_document");
    expect(calls[calls.length - 1]?.cmd).toBe("regenerate_native_model");
    expect(result.volumeMm3).toBe(1234.5);
    expect(result.featureIds).toHaveLength(recipe.steps.length);
    // Feature ids carry the run suffix so repeated builds never collide.
    expect(new Set(result.featureIds).size).toBe(recipe.steps.length);
  });

  it("REGRESSION: every authored cross-reference names a real earlier feature id, not a symbolic name", async () => {
    // The owner's runtime failure: the union steps still said tool_feature:
    // "plate", so authoring was refused with REFERENCE_INVALIDATED and every
    // chained recipe rolled back. This guard fails if references ever go
    // unrewritten again.
    for (const target of QUICK_PART_RECIPES.filter((r) => r.steps.some((s) => stepReferences(s).length > 0))) {
      const { invoke, calls } = recordingInvoke();
      await buildQuickPart(invoke, target);
      const authoredIds: string[] = [];
      const authorCalls = calls.filter((c) => c.cmd === "author_model_feature");
      authorCalls.forEach((call, index) => {
        const request = call.args?.request as { feature_id: string; operation: Record<string, unknown> };
        for (const key of ["tool_feature", "target_feature"]) {
          const ref = request.operation[key];
          if (typeof ref !== "string") continue;
          // The referenced id must be one THIS run authored EARLIER — a
          // symbolic recipe name ("plate") never exists in the model.
          expect(authoredIds, `${target.id} step ${index + 1} ${key}=${ref}`).toContain(ref);
          expect(ref.startsWith("qp-"), `${target.id}: ${key} must be rewritten, got "${ref}"`).toBe(true);
        }
        authoredIds.push(request.feature_id);
      });
    }
  });

  it("rewriteFeatureRefs rewrites union tools and leaves untouched ops alone", () => {
    const resolve = (name: string) => `qp-run-1-${name}`;
    expect(rewriteFeatureRefs({ op: "boolean_active", kind: "union", tool_feature: "plate" }, resolve)).toEqual({
      op: "boolean_active",
      kind: "union",
      tool_feature: "qp-run-1-plate",
    });
    const extrude = { op: "extrude_profile" as const, profile: rectangleProfile(1, 1), vector_mm: [0, 0, 1] as [number, number, number] };
    expect(rewriteFeatureRefs(extrude, resolve)).toBe(extrude);
  });

  it("progresses through capture, authoring, regeneration and done", async () => {
    const { invoke } = recordingInvoke();
    const phases: string[] = [];
    await buildQuickPart(invoke, recipe, (progress) => phases.push(progress.phase));
    expect(phases[0]).toBe("capturing");
    expect(phases).toContain("authoring");
    expect(phases).toContain("regenerating");
    expect(phases[phases.length - 1]).toBe("done");
  });

  it("rolls the session back and names the failing step when authoring fails", async () => {
    const calls: Array<{ cmd: string }> = [];
    const invoke = vi.fn(async (cmd: string): Promise<unknown> => {
      calls.push({ cmd });
      if (cmd === "author_model_feature") {
        throw new Error("CUT_EXTRUDE_TARGET_MISSING: nope");
      }
      return "{}";
    }) as unknown as InvokeFn;

    await expect(buildQuickPart(invoke, recipe)).rejects.toMatchObject({
      name: "QuickPartError",
      rolledBack: true,
    });
    expect(calls[calls.length - 1]?.cmd).toBe("undo_operation");
  });

  it("rolls back when regeneration fails after authoring", async () => {
    const calls: Array<{ cmd: string }> = [];
    const invoke = vi.fn(async (cmd: string): Promise<unknown> => {
      calls.push({ cmd });
      if (cmd === "regenerate_native_model") {
        throw new Error("NATIVE_MODEL_REGENERATION_FAILED: bore misses the body");
      }
      return "{}";
    }) as unknown as InvokeFn;

    const error = await buildQuickPart(invoke, recipe).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(QuickPartError);
    expect((error as QuickPartError).rolledBack).toBe(true);
    expect(calls[calls.length - 1]?.cmd).toBe("undo_operation");
  });

  it("does not roll back (nothing to roll back) when the undo frame itself fails", async () => {
    const calls: Array<{ cmd: string }> = [];
    const invoke = vi.fn(async (cmd: string): Promise<unknown> => {
      calls.push({ cmd });
      if (cmd === "undo_snapshot") throw new Error("STACK_POISONED");
      return "{}";
    }) as unknown as InvokeFn;

    const error = await buildQuickPart(invoke, recipe).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(QuickPartError);
    expect((error as QuickPartError).rolledBack).toBe(false);
    expect(calls).toHaveLength(1);
  });
});

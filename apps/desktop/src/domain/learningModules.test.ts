import { describe, expect, it } from "vitest";
import {
  LEARNING_MODULES,
  checkKernelTask,
  checkQuizAnswer,
  checkVerification,
  moduleById,
  type LearningModule,
  type VerificationStep,
} from "./learningModules";

const REQUIRED_ORDER = [
  "cad-sketching-primitives",
  "step-import-inspection",
  "dimensioning-gdt",
  "materials-selection",
  "machining-feeds-speeds",
  "intro-fea-static-stress",
  "boolean-operations",
  "export-collaboration",
  "ai-assisted-engineering",
];

describe("learning module catalog", () => {
  it("contains exactly 9 modules with unique, well-formed metadata", () => {
    expect(LEARNING_MODULES).toHaveLength(9);

    const ids = LEARNING_MODULES.map((module) => module.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const module of LEARNING_MODULES) {
      expect(module.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(module.title.trim().length).toBeGreaterThan(0);
      expect(module.description.trim().length).toBeGreaterThan(0);
      expect(module.minutes).toBeGreaterThan(0);
      expect(module.level).toMatch(/^(beginner|intermediate)$/);
      expect(module.steps.length).toBeGreaterThanOrEqual(5);
      expect(module.steps.length).toBeLessThanOrEqual(8);
      expect(module.quiz.length).toBeGreaterThanOrEqual(3);
      expect(module.quiz.length).toBeLessThanOrEqual(5);
    }
  });

  it("declares the required modules in the required order", () => {
    expect(LEARNING_MODULES.map((module) => module.id)).toEqual(REQUIRED_ORDER);
  });

  it("gives every quiz question a valid answer key", () => {
    for (const module of LEARNING_MODULES) {
      expect(new Set(module.quiz.map((q) => q.id)).size).toBe(module.quiz.length);
      for (const question of module.quiz) {
        expect(question.id.trim().length).toBeGreaterThan(0);
        expect(question.prompt.trim().length).toBeGreaterThan(0);
        expect(question.explanation.trim().length).toBeGreaterThan(0);
        expect(question.options.length).toBeGreaterThanOrEqual(3);
        expect(question.options.length).toBeLessThanOrEqual(5);
        expect(Number.isInteger(question.correctIndex)).toBe(true);
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
        for (const option of question.options) {
          expect(option.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("gives every module at least one verification step with sane numbers", () => {
    for (const module of LEARNING_MODULES) {
      const verifications = module.steps
        .map((step) => step.verification)
        .filter((v): v is VerificationStep => v !== undefined);
      expect(verifications.length).toBeGreaterThanOrEqual(1);
      for (const verification of verifications) {
        expect(Number.isFinite(verification.answer)).toBe(true);
        expect(Number.isFinite(verification.tolerance)).toBe(true);
        expect(verification.tolerance).toBeGreaterThan(0);
        expect(verification.unit.trim().length).toBeGreaterThan(0);
        expect(verification.hint.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("fills every step with real teaching text", () => {
    for (const module of LEARNING_MODULES) {
      expect(new Set(module.steps.map((step) => step.id)).size).toBe(
        module.steps.length,
      );
      for (const step of module.steps) {
        expect(step.id.trim().length).toBeGreaterThan(0);
        expect(step.title.trim().length).toBeGreaterThan(0);
        expect(step.concept.trim().length).toBeGreaterThan(0);
        const sentences = step.concept
          .split(/[.!?]+/)
          .map((part) => part.trim())
          .filter((part) => part.length > 0);
        expect(sentences.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

describe("checkQuizAnswer", () => {
  it("returns correct=true for the correct index on every question", () => {
    for (const module of LEARNING_MODULES) {
      for (const question of module.quiz) {
        const result = checkQuizAnswer(module.id, question.id, question.correctIndex);
        expect(result).not.toBeNull();
        expect(result!.correct).toBe(true);
        expect(result!.correctIndex).toBe(question.correctIndex);
        expect(result!.explanation.length).toBeGreaterThan(0);
      }
    }
  });

  it("returns correct=false for a wrong index, with matching correctIndex", () => {
    for (const module of LEARNING_MODULES) {
      for (const question of module.quiz) {
        const wrongIndex = (question.correctIndex + 1) % question.options.length;
        expect(wrongIndex).not.toBe(question.correctIndex);
        const result = checkQuizAnswer(module.id, question.id, wrongIndex);
        expect(result).not.toBeNull();
        expect(result!.correct).toBe(false);
        expect(result!.correctIndex).toBe(question.correctIndex);
      }
    }
  });

  it("returns null for an unknown module or unknown question", () => {
    const first = LEARNING_MODULES[0];
    expect(checkQuizAnswer("no-such-module", "q1", 0)).toBeNull();
    expect(checkQuizAnswer(first.id, "no-such-question", 0)).toBeNull();
  });
});

describe("checkVerification", () => {
  it("accepts the exact answer and values within tolerance", () => {
    for (const module of LEARNING_MODULES) {
      const step = module.steps.find((s) => s.verification);
      expect(step).toBeDefined();
      const verification = step!.verification!;
      const exact = checkVerification(module.id, step!.id, verification.answer);
      expect(exact).not.toBeNull();
      expect(exact!.correct).toBe(true);
      expect(exact!.expected).toBe(verification.answer);
      expect(exact!.tolerance).toBe(verification.tolerance);
      expect(exact!.unit).toBe(verification.unit);

      const inside = checkVerification(
        module.id,
        step!.id,
        verification.answer + verification.tolerance / 2,
      );
      expect(inside!.correct).toBe(true);
    }
  });

  it("rejects values far outside the tolerance, on both sides", () => {
    for (const module of LEARNING_MODULES) {
      const step = module.steps.find((s) => s.verification);
      const verification = step!.verification!;
      const high = checkVerification(
        module.id,
        step!.id,
        verification.answer + verification.tolerance * 10,
      );
      expect(high!.correct).toBe(false);
      const low = checkVerification(
        module.id,
        step!.id,
        verification.answer - verification.tolerance * 10,
      );
      expect(low!.correct).toBe(false);
    }
  });

  it("returns null for an unknown module, step, or step without verification", () => {
    const first = LEARNING_MODULES[0];
    expect(checkVerification("no-such-module", "s1", 0)).toBeNull();
    expect(checkVerification(first.id, "no-such-step", 0)).toBeNull();
    const stepWithoutVerification = first.steps.find((s) => !s.verification);
    expect(stepWithoutVerification).toBeDefined();
    expect(
      checkVerification(first.id, stepWithoutVerification!.id, 0),
    ).toBeNull();
  });
});

describe("verification spot-checks (recomputed in the test)", () => {
  it("reproduces the machining spindle RPM: 300 SFM, 12 mm end mill", () => {
    const module = moduleById("machining-feeds-speeds")!;
    const step = module.steps.find((s) => s.id === "material-removal-rate")!;
    const verification = step.verification!;
    const recomputed = (300 * 12) / (Math.PI * 12);
    expect(Math.abs(recomputed - verification.answer)).toBeLessThanOrEqual(
      verification.tolerance,
    );
  });

  it("reproduces the FEA safety factor: 276 MPa yield / 92 MPa stress", () => {
    const module = moduleById("intro-fea-static-stress")!;
    const step = module.steps.find((s) => s.id === "safety-factor")!;
    const verification = step.verification!;
    const recomputed = 276 / 92;
    expect(Math.abs(recomputed - verification.answer)).toBeLessThanOrEqual(
      verification.tolerance,
    );
  });

  it("reproduces the extrusion volume: π × 20² × 15 mm³", () => {
    const module = moduleById("cad-sketching-primitives")!;
    const step = module.steps.find((s) => s.id === "extrusion")!;
    const verification = step.verification!;
    const recomputed = Math.PI * 20 * 20 * 15;
    expect(Math.abs(recomputed - verification.answer)).toBeLessThanOrEqual(
      verification.tolerance,
    );
  });

  it("reproduces the STEP bounding-box volume: 120 × 60 × 40 mm³", () => {
    const module = moduleById("step-import-inspection")!;
    const step = module.steps.find((s) => s.id === "volume-area-bounding-box")!;
    const verification = step.verification!;
    const recomputed = 120 * 60 * 40;
    expect(Math.abs(recomputed - verification.answer)).toBeLessThanOrEqual(
      verification.tolerance,
    );
  });
});

// Guard against accidental structural drift of the catalog shape.
const _typeCheck: LearningModule = LEARNING_MODULES[0];
void _typeCheck;

describe("checkKernelTask — kernel-backed proof of understanding", () => {
  it("create-box step passes only when the measured volume matches", () => {
    const step = moduleById("cad-sketching-primitives")!.steps.find((s) => s.id === "extrusion")!;
    const task = step.kernelTask!;
    expect(task.kind).toBe("create-box");

    const pass = checkKernelTask(task, { volume_mm3: 100000, area_mm2: 0, face_count: 6, edge_count: 12 });
    expect(pass.passed).toBe(true);
    expect(pass.metric).toBe("volume_mm3");

    const fail = checkKernelTask(task, { volume_mm3: 8000, area_mm2: 0, face_count: 6, edge_count: 12 });
    expect(fail.passed).toBe(false);
    expect(fail.actual).toBe(8000);
  });

  it("load-sample step verifies the bundled 10×20×30 box volume (6000 mm³, ±1)", () => {
    const step = moduleById("step-import-inspection")!.steps.find((s) => s.id === "volume-area-bounding-box")!;
    const task = step.kernelTask!;
    expect(task.kind).toBe("load-sample");
    expect(checkKernelTask(task, { volume_mm3: 6000, area_mm2: 2200, face_count: 6, edge_count: 12 }).passed).toBe(true);
    expect(checkKernelTask(task, { volume_mm3: 5999.5, area_mm2: 2200, face_count: 6, edge_count: 12 }).passed).toBe(true);
    expect(checkKernelTask(task, { volume_mm3: 6002, area_mm2: 2200, face_count: 6, edge_count: 12 }).passed).toBe(false);
  });

  it("integer metrics are exact and a non-finite measurement never passes", () => {
    const countTask = {
      kind: "load-sample" as const,
      prompt: "x",
      expect: { metric: "face_count" as const, expected: 6, tolerance: 0 },
      hint: "x",
    };
    expect(checkKernelTask(countTask, { volume_mm3: 0, area_mm2: 0, face_count: 6, edge_count: 12 }).passed).toBe(true);
    expect(checkKernelTask(countTask, { volume_mm3: 0, area_mm2: 0, face_count: 5, edge_count: 12 }).passed).toBe(false);

    const volTask = {
      kind: "load-sample" as const,
      prompt: "x",
      expect: { metric: "volume_mm3" as const, expected: 6000, tolerance: 1 },
      hint: "x",
    };
    expect(checkKernelTask(volTask, { volume_mm3: Number.NaN, area_mm2: 0, face_count: 6, edge_count: 12 }).passed).toBe(false);
  });

  it("face-edge-topology load-sample task verifies the box edge count (12, exact)", () => {
    const step = moduleById("step-import-inspection")!.steps.find((s) => s.id === "face-edge-topology")!;
    const task = step.kernelTask!;
    expect(task.kind).toBe("load-sample");
    expect(task.expect.metric).toBe("edge_count");
    expect(checkKernelTask(task, { volume_mm3: 6000, area_mm2: 2200, face_count: 6, edge_count: 12 }).passed).toBe(true);
    expect(checkKernelTask(task, { volume_mm3: 6000, area_mm2: 2200, face_count: 6, edge_count: 11 }).passed).toBe(false);
  });
});

// Contract tests for the procedural demonstrations and the expanded lesson
// catalog: demos render their final frame under reduced motion, and every
// catalog lesson keeps a unique id, ordered prerequisites, and demonstration
// ids that LessonStudio actually implements.

import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { ExtrudeDemo } from "./ExtrudeDemo";
import { BooleanDemo } from "./BooleanDemo";
import { RevolveDemo } from "./RevolveDemo";
import { STUDIO_LESSONS } from "../../domain/learn/lessonCatalog";

vi.mock("../../domain/learn/useNarration", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../domain/learn/useNarration")>();
  return { ...actual, prefersReducedMotion: () => true };
});

afterEach(cleanup);

const DEMO_IDS_IMPLEMENTED = new Set([
  "concentric-circles",
  "extrude-basics",
  "boolean-cut",
  "revolve-basics",
]);

describe("procedural demonstrations", () => {
  it("ExtrudeDemo final frame shows the volume law", () => {
    render(<ExtrudeDemo />);
    expect(screen.getByText("volume = area × depth")).toBeTruthy();
    expect(screen.getByText(/guided, not live CAD geometry/)).toBeTruthy();
  });

  it("BooleanDemo final frame shows the cut result", () => {
    render(<BooleanDemo />);
    expect(screen.getByText("boolean cut: base − tool")).toBeTruthy();
  });

  it("RevolveDemo final frame shows the solid of revolution", () => {
    render(<RevolveDemo />);
    expect(screen.getByText(/solid of revolution/)).toBeTruthy();
  });
});

describe("lesson catalog", () => {
  it("carries the four Studio lessons with unique ids", () => {
    const ids = STUDIO_LESSONS.map((l) => l.id);
    expect(ids).toEqual([
      "edu-001-concentric-circles",
      "edu-002-extrude-basics",
      "edu-003-boolean-cut",
      "edu-004-revolve-basics",
    ]);
  });

  it("every prerequisite references an earlier lesson (no forward deps)", () => {
    const seen = new Set<string>();
    for (const lesson of STUDIO_LESSONS) {
      for (const prereq of lesson.prerequisites) {
        expect(seen.has(prereq)).toBe(true);
      }
      seen.add(lesson.id);
    }
  });

  it("every demonstration id is implemented in LessonStudio", () => {
    for (const lesson of STUDIO_LESSONS) {
      for (const step of lesson.steps) {
        if (step.demonstration) {
          expect(
            DEMO_IDS_IMPLEMENTED.has(step.demonstration),
            `lesson ${lesson.id} references unimplemented demo ${step.demonstration}`,
          ).toBe(true);
        }
      }
    }
  });

  it("every modelling lesson hands the learner to the real workbench", () => {
    for (const lesson of STUDIO_LESSONS.slice(1)) {
      const hrefs = lesson.steps.map((s) => s.workbenchHref).filter(Boolean);
      expect(hrefs.length, `${lesson.id} needs a workbench link`).toBeGreaterThan(0);
    }
  });
});

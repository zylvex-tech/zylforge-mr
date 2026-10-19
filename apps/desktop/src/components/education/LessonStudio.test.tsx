import { cleanup, fireEvent, render, screen, act, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LessonStudio } from "./LessonStudio";
import { FIRST_LESSON } from "../../domain/learn/lessons/firstConcentricCircles";
import { SketchProvider } from "../../contexts/SketchContext";
import { useLessonProgress } from "../../domain/learn/lessonProgress";
import type { SketchDocument } from "../engineering/SketchCanvas";

/**
 * Learning Studio integration tests (Slices 2–5). These drive the Studio the
 * way a learner does and assert the CRITICAL contract: lesson completion
 * requires the REAL sketch document to contain a valid concentric pair — the
 * demonstration and narration can never substitute for the student's work.
 */

afterEach(cleanup);

function docWithCircles(circles: { cx: number; cy: number; r: number }[]): SketchDocument {
  const points: SketchDocument["points"] = [];
  const segments: SketchDocument["segments"] = [];
  circles.forEach(({ cx, cy, r }, i) => {
    const id = `c${i}`;
    points.push({ id, x: cx, y: cy, fixed: false });
    segments.push({ id: `s${i}`, type: "circle", center: id, radius: r });
  });
  return {
    points,
    segments,
    constraints: [],
    metadata: {
      created: "2026-10-19T00:00:00.000Z",
      modified: "2026-10-19T00:00:00.000Z",
      units: "mm",
      gridSize: 5,
    },
  };
}

function renderStudio(initialSketch: SketchDocument | null = null) {
  // The progress store is module-level and localStorage-backed: reset this
  // lesson's record so tests start from an honest, empty state.
  useLessonProgress.getState().reset(FIRST_LESSON.id);
  return render(
    <SketchProvider initialSketch={initialSketch}>
      <MemoryRouter>
        <LessonStudio lesson={FIRST_LESSON} />
      </MemoryRouter>
    </SketchProvider>,
  );
}

/** Advance through non-action steps until the named step is current.
 *  Action steps whose validation would fail are passed via the tool/
 *  document they need: `options` supplies the tool-selection answer when the
 *  current step is a tool check (the Studio reads the tool at check time). */
async function advanceTo(stepTitle: string, options: { tool?: string } = {}) {
  for (let guard = 0; guard < 12; guard += 1) {
    const heading = document.querySelector("h4.lesson-step-title");
    if (heading?.textContent === stepTitle) return;
    const next = screen.queryByRole("button", { name: /next step|complete lesson|continue/i });
    const start = screen.queryByRole("button", { name: /check my work/i });
    if (next) {
      fireEvent.click(next);
    } else if (start) {
      // Tool-selection steps carry a real dropdown in the Studio; choose the
      // learner's tool there before checking, like a real learner would.
      const toolSelect = document.querySelector<HTMLSelectElement>("select[data-testid='lesson-tool-select']");
      if (toolSelect && options.tool) {
        fireEvent.change(toolSelect, { target: { value: options.tool } });
      }
      fireEvent.click(start);
      await act(async () => {});
      const after = screen.queryByRole("button", { name: /next step|complete lesson/i });
      if (after) fireEvent.click(after);
      else return; // failed check — caller asserts the failure
    } else {
      return;
    }
    await act(async () => {});
  }
}

describe("LessonStudio — shell and progression", () => {
  it("renders the lesson title, objectives, phase badge and step list", () => {
    renderStudio();
    expect(screen.getByText(FIRST_LESSON.title)).toBeTruthy();
    const objective = document.querySelector(".lesson-studio-objective");
    expect(objective?.textContent).toContain("Draw circles with the real Circle tool");
    expect(screen.getByText(/Step 1 \/ \d+/)).toBeTruthy();
    expect(screen.getByRole("region", { name: `Learning Studio: ${FIRST_LESSON.title}` })).toBeTruthy();
  });

  it("starts the lesson from Ready and shows the welcome step", () => {
    renderStudio();
    // Welcome is the first step: its title is visible immediately (heading,
    // distinct from the same string in the side step-list).
    expect(screen.getByRole("heading", { name: "Welcome", level: 4 })).toBeTruthy();
  });

  it("exits cleanly and offers resume (progress preserved)", () => {
    renderStudio();
    fireEvent.click(screen.getByRole("button", { name: "Exit lesson" }));
    expect(screen.getByText(/You exited at step/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Resume lesson" }));
    expect(screen.getByRole("heading", { name: "Welcome", level: 4 })).toBeTruthy();
  });
});

describe("LessonStudio — REAL document validation (the critical contract)", () => {
  it("FAILS the circle steps when the real sketch has no circles, with an honest reason", async () => {
    renderStudio(docWithCircles([]));
    await advanceTo("Draw the first circle", { tool: "circle" });
    const check = screen.queryByRole("button", { name: "Check my work" });
    expect(check).toBeTruthy();
    if (check) {
      fireEvent.click(check);
      await act(async () => {});
      await waitFor(() => {
        expect(screen.getByText(/found 0/i)).toBeTruthy();
      });
    }
  });

  it("completes the FULL lesson when the real document holds a valid concentric pair", async () => {
    renderStudio(
      docWithCircles([
        { cx: 100, cy: 100, r: 15 },
        { cx: 100.2, cy: 100, r: 30 },
      ]),
    );
    await advanceTo("__never__", { tool: "circle" }); // walk everything; completion flag is the assertion
    await waitFor(() => {
      const completed = useLessonProgress.getState().byLessonId[FIRST_LESSON.id];
      expect(completed?.completed).toBe(true);
    });
  }, 20000);

  it("never records completion for a non-concentric pair", async () => {
    renderStudio(
      docWithCircles([
        { cx: 100, cy: 100, r: 15 },
        { cx: 180, cy: 100, r: 30 },
      ]),
    );
    await advanceTo("Draw the second circle", { tool: "circle" });
    const check = screen.queryByRole("button", { name: "Check my work" });
    if (check) {
      fireEvent.click(check);
      await act(async () => {});
      await waitFor(() => {
        expect(screen.getByText(/share the same centre/i)).toBeTruthy();
      });
    }
    const progress = useLessonProgress.getState().byLessonId[FIRST_LESSON.id];
    expect(progress?.completed ?? false).toBe(false);
  });
});

describe("LessonStudio — narration as enhancement only", () => {
  it("narration toggle renders and the lesson works with it off", () => {
    renderStudio();
    const toggle = screen.getByLabelText(/Narration/) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    // Welcome step is visible regardless of narration.
    expect(screen.getByText("Welcome")).toBeTruthy();
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
  });

  it("speechSynthesis is never required: unavailable runtime still renders instructions", () => {
    renderStudio();
    const paragraph = document.querySelector(".lesson-step-instruction");
    expect(paragraph?.textContent).toContain("first engineering sketch");
  });
});

describe("LessonStudio — workbench link (real engineering transition)", () => {
  it("the open-workbench step links into the real Sketch workbench route", async () => {
    renderStudio();
    await advanceTo("Open the real Sketch workbench");
    const link = screen.queryByRole("link", { name: /Open the Sketch Workbench/i });
    expect(link).toBeTruthy();
    expect(link?.getAttribute("href")).toBe("/app/engineering/sketch");
  });
});

describe("lessonProgress — the four distinct progress states", () => {
  it("distinguishes opened / stepReached / validationPassed / completed", () => {
    const store = useLessonProgress.getState();
    store.reset("t-lesson");
    store.recordOpened("t-lesson");
    let p = useLessonProgress.getState().byLessonId["t-lesson"];
    expect(p.opened).toBe(true);
    expect(p.completed).toBe(false);
    store.recordStepReached("t-lesson", 3);
    p = useLessonProgress.getState().byLessonId["t-lesson"];
    expect(p.stepReached).toBe(3);
    expect(p.validationPassed).toBe(false);
    store.recordValidation("t-lesson", false, "not yet");
    p = useLessonProgress.getState().byLessonId["t-lesson"];
    expect(p.validationPassed).toBe(false);
    expect(p.lastReason).toBe("not yet");
    store.recordValidation("t-lesson", true);
    p = useLessonProgress.getState().byLessonId["t-lesson"];
    expect(p.validationPassed).toBe(true);
    store.recordCompleted("t-lesson");
    p = useLessonProgress.getState().byLessonId["t-lesson"];
    expect(p.completed).toBe(true);
    expect(p.completedAt).toBeTruthy();
    store.reset("t-lesson");
  });
});

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import LessonBuilderPanel, { lessonStepLabel } from "./LessonBuilderPanel";
import { useEducationProgress } from "../../domain/education/progressStore";

// EDU-009 — the lesson builder writes ordered module/note steps into the real
// education store; the rendered lesson repeats exactly those steps back.

function resetStore(): void {
  useEducationProgress.setState({
    completedModuleIds: [],
    passedTaskIds: [],
    badges: [],
    courses: [],
    lessons: [],
    submissions: [],
    hydrated: true,
  });
}

beforeEach(resetStore);
afterEach(() => {
  cleanup();
  resetStore();
});

describe("LessonBuilderPanel — real store only", () => {
  it("labels module and note steps readably", () => {
    expect(lessonStepLabel({ kind: "module", moduleId: "cad-sketching-primitives" })).toBe(
      "Module: CAD Sketching & Primitives",
    );
    expect(lessonStepLabel({ kind: "note", text: "Measure twice" })).toBe("Measure twice");
    // An unknown module id is shown as-is, never invented.
    expect(lessonStepLabel({ kind: "module", moduleId: "ghost" })).toBe("Module: ghost");
  });

  it("shows an honest empty state when no lessons exist", () => {
    render(<LessonBuilderPanel />);
    expect(screen.getByText("No lessons yet")).toBeTruthy();
    expect(screen.getByText("No steps yet")).toBeTruthy();
  });

  it("builds a lesson from module + note steps into the store", () => {
    render(<LessonBuilderPanel />);
    // Add a module step via the module select.
    fireEvent.change(screen.getByLabelText("Add a module step"), {
      target: { value: "cad-sketching-primitives" },
    });
    // Add a note step via the inline form.
    fireEvent.change(screen.getByLabelText("Add a custom note step"), {
      target: { value: "Measure the extrusion depth" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    expect(screen.getByText("Module: CAD Sketching & Primitives")).toBeTruthy();
    expect(screen.getByText("Measure the extrusion depth")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Lesson title"), {
      target: { value: "First solid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create lesson" }));

    const lessons = useEducationProgress.getState().lessons;
    expect(lessons).toHaveLength(1);
    expect(lessons[0].title).toBe("First solid");
    expect(lessons[0].steps).toEqual([
      { kind: "module", moduleId: "cad-sketching-primitives" },
      { kind: "note", text: "Measure the extrusion depth" },
    ]);
    expect(screen.getByText("First solid")).toBeTruthy();
    expect(screen.getByText(/2 steps/)).toBeTruthy();
  });

  it("disables creation until at least one step exists", () => {
    render(<LessonBuilderPanel />);
    fireEvent.change(screen.getByLabelText("Lesson title"), {
      target: { value: "Empty" },
    });
    const submit = screen.getByRole("button", { name: "Create lesson" });
    expect(submit).toHaveProperty("disabled", true);
    expect(useEducationProgress.getState().lessons).toHaveLength(0);
  });

  it("removes a step before creation", () => {
    render(<LessonBuilderPanel />);
    fireEvent.change(screen.getByLabelText("Add a module step"), {
      target: { value: "cad-sketching-primitives" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove step 1" }));
    expect(screen.getByText("No steps yet")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create lesson" })).toHaveProperty(
      "disabled",
      true,
    );
  });
});

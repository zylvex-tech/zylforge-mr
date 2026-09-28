import { afterEach, describe, expect, it } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import MyProgressPanel, { kernelTaskLabel } from "./MyProgressPanel";
import { useEducationProgress } from "../../domain/education/progressStore";
import { useLearnProgress, emptyProgress, completeLesson } from "../../domain/learn/learnProgressStore";
import { LEARNING_MODULES } from "../../domain/learningModules";
import { pathLessonIds } from "../../domain/learn/pathProgress";
import { ALL_MDF_COURSES, ALL_MDF_MODULES, ALL_MDF_PATHS } from "../../domain/learn/content/mechanicalDesignFoundations";

// My Progress (EDU-003) — every figure shown must come from the persisted
// stores. These tests seed the stores directly (hydrated, no disk) and
// assert the panel renders exactly that real state.

afterEach(cleanup);

function seedStores(options?: {
  modules?: string[];
  tasks?: string[];
  badges?: string[];
  lessons?: string[];
}) {
  useEducationProgress.setState({
    completedModuleIds: options?.modules ?? [],
    passedTaskIds: options?.tasks ?? [],
    badges: options?.badges ?? [],
    hydrated: true,
  });
  let progress = emptyProgress();
  for (const id of options?.lessons ?? []) {
    progress = completeLesson(progress, id, 1);
  }
  useLearnProgress.setState({ ...progress, hydrated: true });
}

describe("MyProgressPanel — real state only", () => {
  it("shows honest empty states when no progress has been recorded", () => {
    seedStores();
    render(<MemoryRouter><MyProgressPanel /></MemoryRouter>);
    expect(screen.getByText("No modules completed yet")).toBeTruthy();
    expect(screen.getByText("No kernel-backed tasks passed yet")).toBeTruthy();
    expect(screen.getByText("No badges earned yet")).toBeTruthy();
    // The path is real curriculum — it shows 0% from an empty lesson store.
    expect(screen.getByText(/0% complete/)).toBeTruthy();
  });

  it("renders completed modules, passed tasks and earned badges from the stores", () => {
    seedStores({
      modules: ["cad-sketching-primitives"],
      tasks: ["cad-sketching-primitives:extrusion"],
      badges: ["cad-modeler"],
    });
    render(<MemoryRouter><MyProgressPanel /></MemoryRouter>);
    // Badge cad-modeler derives from the completed module.
    expect(screen.getByText("1/9 modules completed · persisted on this device")).toBeTruthy();
    // Scoped queries: the module title legitimately appears in both the
    // completed-modules badge and the kernel-task label.
    expect(screen.getByLabelText("Completed modules").textContent).toContain(
      "CAD Sketching & Primitives",
    );
    expect(screen.getByText("🏅 CAD Modeler")).toBeTruthy();
    expect(screen.getByLabelText("Passed kernel-backed tasks").textContent).toContain(
      "From Sketch to Solid: Extrusion",
    );
  });

  it("computes learning-path progress from real lesson completion", () => {
    const path = ALL_MDF_PATHS[0];
    const ids = pathLessonIds(path, ALL_MDF_COURSES, ALL_MDF_MODULES);
    seedStores({ lessons: [ids[0]] });
    render(<MemoryRouter><MyProgressPanel /></MemoryRouter>);
    const expectedPercent = Math.round((1 / ids.length) * 100);
    expect(
      screen.getByText(`${expectedPercent}% complete · 1/${ids.length} lessons`),
    ).toBeTruthy();
    const card = screen.getByLabelText(`Learning path: ${path.title}`);
    expect(card.getAttribute("href")).toBe(`/app/learn/path/${path.slug}`);
  });

  it("never invents a task label for an unknown task id", () => {
    expect(kernelTaskLabel("ghost-module:ghost-step")).toBe("ghost-module · ghost-step");
    expect(kernelTaskLabel("ghost-module")).toBe("ghost-module");
  });

  it("labels a known task with its module and step titles", () => {
    const label = kernelTaskLabel("step-import-inspection:watertightness");
    expect(label).toContain("STEP Import & Inspection");
    expect(label).toContain("Watertightness");
  });
});

describe("MyProgressPanel — capability agreement", () => {
  it("exposes the sections EDU-003 claims as live capabilities", () => {
    seedStores();
    render(<MemoryRouter><MyProgressPanel /></MemoryRouter>);
    // The registry capability "Learning path progress" must have a surface.
    expect(screen.getByLabelText("Learning paths")).toBeTruthy();
    expect(screen.getByLabelText("Detailed learning progress")).toBeTruthy();
    // Module count derives from the same catalog the Module Library uses.
    expect(LEARNING_MODULES.length).toBe(9);
  });
});

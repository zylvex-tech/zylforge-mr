import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import CourseManagementPanel from "./CourseManagementPanel";
import { useEducationProgress } from "../../domain/education/progressStore";

// EDU-008 — course creation and progress overview must read and write the real
// store: creating a course persists it there, progress percentages come from
// recorded module completion, and an empty store renders an honest empty state.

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

describe("CourseManagementPanel — real store only", () => {
  it("shows an honest empty state when no courses exist", () => {
    render(<CourseManagementPanel />);
    expect(screen.getByText("No courses yet")).toBeTruthy();
    // Overall line is real arithmetic, not a fabricated percentage.
    expect(screen.getByText(/0% complete · 0\/9 modules/)).toBeTruthy();
  });

  it("creates a course into the store via the form", () => {
    render(<CourseManagementPanel />);
    fireEvent.change(screen.getByLabelText("Course name"), {
      target: { value: "Intro to Mechanical Design" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "First-year course" },
    });
    fireEvent.click(screen.getByLabelText("CAD Sketching & Primitives"));
    fireEvent.click(screen.getByRole("button", { name: "Create course" }));

    const courses = useEducationProgress.getState().courses;
    expect(courses).toHaveLength(1);
    expect(courses[0].name).toBe("Intro to Mechanical Design");
    expect(courses[0].moduleIds).toEqual(["cad-sketching-primitives"]);
    expect(screen.getByText("Intro to Mechanical Design")).toBeTruthy();
  });

  it("rejects an empty course name with a visible error", () => {
    render(<CourseManagementPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Create course" }));
    expect(screen.getByRole("alert").textContent).toMatch(/name is required/i);
    expect(useEducationProgress.getState().courses).toHaveLength(0);
  });

  it("computes per-course completion from recorded progress", () => {
    useEducationProgress.setState({
      courses: [
        {
          id: "course-1",
          name: "Statics",
          description: "",
          moduleIds: ["cad-sketching-primitives", "step-import-inspection"],
          createdAt: "2026-09-25T10:00:00.000Z",
        },
      ],
      completedModuleIds: ["cad-sketching-primitives"],
      badges: ["cad-modeler"],
    });
    render(<CourseManagementPanel />);
    expect(screen.getByText("1/2 modules complete (50%)")).toBeTruthy();
    // Overall line is across ALL 9 modules: 1 completed → 11%.
    expect(screen.getByText(/11% complete · 1\/9 modules · 1 badges earned/)).toBeTruthy();
  });

  it("deletes a course from the store", () => {
    useEducationProgress.setState({
      courses: [
        {
          id: "course-1",
          name: "Doomed",
          description: "",
          moduleIds: [],
          createdAt: "",
        },
      ],
    });
    render(<CourseManagementPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(useEducationProgress.getState().courses).toHaveLength(0);
    expect(screen.getByText("No courses yet")).toBeTruthy();
  });
});

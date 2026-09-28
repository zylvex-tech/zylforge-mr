import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import AssignmentsBoardPanel from "./AssignmentsBoardPanel";
import { useInstitutionAdmin } from "../../domain/institutionAdmin";

// EDU-008 (assignments board) — creating an assignment and advancing a
// per-learner status write the real local store; empty rosters render an
// honest pointer instead of a fake board.

beforeEach(() => {
  useInstitutionAdmin.getState().reset();
});
afterEach(cleanup);

describe("AssignmentsBoardPanel — real store only", () => {
  it("shows an honest empty state when no assignments exist", () => {
    render(<AssignmentsBoardPanel />);
    expect(screen.getByText("No assignments yet")).toBeTruthy();
    // No learners yet → the empty state points at User Management first.
    expect(screen.getByText(/Add learners in User Management first/)).toBeTruthy();
  });

  it("creates an assignment into the store", () => {
    useInstitutionAdmin.getState().addLearner("Ada", "a@local", "student");
    render(<AssignmentsBoardPanel />);
    fireEvent.change(screen.getByLabelText("Assignment title"), {
      target: { value: "Bracket analysis" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create assignment" }));

    const assignments = useInstitutionAdmin.getState().assignments;
    expect(assignments).toHaveLength(1);
    expect(assignments[0].title).toBe("Bracket analysis");
    expect(screen.getByText("Bracket analysis")).toBeTruthy();
  });

  it("advances a per-learner status through assigned → submitted → graded", () => {
    const store = useInstitutionAdmin.getState();
    const learner = store.addLearner("Ada", "a@local", "student");
    store.addAssignment("Bracket", Date.now() + 86_400_000);
    render(<AssignmentsBoardPanel />);

    const cell = screen.getByRole("button", { name: "Not assigned — click to assign" });
    fireEvent.click(cell);
    expect(
      useInstitutionAdmin.getState().assignments[0].statuses[learner.id],
    ).toBe("assigned");
    fireEvent.click(screen.getByRole("button", { name: "Assigned" }));
    expect(
      useInstitutionAdmin.getState().assignments[0].statuses[learner.id],
    ).toBe("submitted");
    fireEvent.click(screen.getByRole("button", { name: "Submitted" }));
    expect(
      useInstitutionAdmin.getState().assignments[0].statuses[learner.id],
    ).toBe("graded");
  });

  it("shows an honest empty roster message on an assignment with no learners", () => {
    useInstitutionAdmin.getState().addAssignment("Bracket", Date.now());
    render(<AssignmentsBoardPanel />);
    expect(screen.getByText("No learners on the roster")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Not assigned — click to assign" })).toBeNull();
  });
});

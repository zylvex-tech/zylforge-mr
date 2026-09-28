import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import InstitutionRosterPanel from "./InstitutionRosterPanel";
import { useInstitutionAdmin } from "../../domain/institutionAdmin";

// EDU-010/EDU-011 — the routed roster must read and write the same local
// institution store: adding a member persists a role, the per-row role select
// writes role assignment, and roleFilter narrows the roster honestly.

beforeEach(() => {
  useInstitutionAdmin.getState().reset();
});
afterEach(cleanup);

describe("InstitutionRosterPanel — real store only", () => {
  it("shows an honest empty state when the roster is empty", () => {
    render(<InstitutionRosterPanel />);
    expect(screen.getByText("No users yet")).toBeTruthy();
  });

  it("adds a member with the selected role into the store", () => {
    render(<InstitutionRosterPanel />);
    fireEvent.change(screen.getByLabelText("Member name"), { target: { value: "Ada" } });
    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "lecturer" } });
    fireEvent.click(screen.getByRole("button", { name: "Add lecturer" }));

    const learners = useInstitutionAdmin.getState().learners;
    expect(learners).toHaveLength(1);
    expect(learners[0].name).toBe("Ada");
    expect(learners[0].role).toBe("lecturer");
  });

  it("assigns a new role through the per-row role select", () => {
    useInstitutionAdmin.getState().addLearner("Grace", "g@local", "student");
    render(<InstitutionRosterPanel />);
    fireEvent.change(screen.getByLabelText("Role of Grace"), { target: { value: "admin" } });
    expect(useInstitutionAdmin.getState().learners[0].role).toBe("admin");
  });

  it("filters the roster by role when roleFilter is set", () => {
    const store = useInstitutionAdmin.getState();
    store.addLearner("Ada", "a@local", "lecturer");
    store.addLearner("Alan", "al@local", "student");
    render(<InstitutionRosterPanel roleFilter="lecturer" title="Lecturer management" />);

    expect(screen.getByText("Ada")).toBeTruthy();
    expect(screen.queryByText("Alan")).toBeNull();
    expect(screen.getByRole("button", { name: "Add lecturer" })).toBeTruthy();
  });

  it("removes a member from the store", () => {
    useInstitutionAdmin.getState().addLearner("Doomed", "", "student");
    render(<InstitutionRosterPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(useInstitutionAdmin.getState().learners).toHaveLength(0);
    expect(screen.getByText("No users yet")).toBeTruthy();
  });
});

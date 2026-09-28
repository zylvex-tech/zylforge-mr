import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import StudentAssignmentsPanel from "./StudentAssignmentsPanel";
import { useInstitutionAdmin } from "../../domain/institutionAdmin";
import { useEducationProgress } from "../../domain/education/progressStore";

// EDU-005 — the student submission flow is real: the panel requests the
// kernel's model document, has it attested by the institution key, persists
// the attested record in the education store, and advances the assignment
// status. Every refusal (no key, no runtime) must surface verbatim and store
// NOTHING — a failed attestation can never look like a submission.

const MODEL_DOC = '{"schema_version":3,"features":[]}';
const ATTESTATION = '{"version":1,"mac":"abc123"}';

function seedRosterAndAssignments() {
  const store = useInstitutionAdmin.getState();
  const learner = store.addLearner("Ada", "a@local", "student");
  const assignment = store.addAssignment("Bracket", Date.now() + 86_400_000);
  return { learner, assignment };
}

beforeEach(() => {
  useInstitutionAdmin.getState().reset();
  useEducationProgress.setState({
    completedModuleIds: [],
    passedTaskIds: [],
    badges: [],
    courses: [],
    lessons: [],
    submissions: [],
    hydrated: true,
  });
});
afterEach(cleanup);

function successInvoke() {
  return vi
    .fn()
    .mockResolvedValueOnce(MODEL_DOC)
    .mockResolvedValueOnce(ATTESTATION);
}

describe("StudentAssignmentsPanel — real submission flow", () => {
  it("shows an honest empty state when no learners exist", () => {
    render(<StudentAssignmentsPanel invoke={vi.fn()} />);
    expect(screen.getByText("No learners on this device yet")).toBeTruthy();
  });

  it("points at the lecturer side when no assignments exist yet", () => {
    useInstitutionAdmin.getState().addLearner("Ada", "a@local", "student");
    render(<StudentAssignmentsPanel invoke={vi.fn()} />);
    expect(screen.getByText("No assignments yet")).toBeTruthy();
  });

  it("attests and stores a submission, advancing the assignment status", async () => {
    const { learner, assignment } = seedRosterAndAssignments();
    const invoke = successInvoke();
    render(<StudentAssignmentsPanel invoke={invoke} />);

    fireEvent.change(screen.getByLabelText("Submitting as"), {
      target: { value: learner.id },
    });
    fireEvent.change(screen.getByLabelText("Assignment"), {
      target: { value: assignment.id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit with attestation" }));

    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());

    // Both kernel commands ran, in order, with the real document as input.
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke.mock.calls[0][0]).toBe("submission_model_document");
    expect(invoke.mock.calls[1][0]).toBe("submission_attest");
    expect(invoke.mock.calls[1][1]).toEqual({ model: MODEL_DOC, tier: "guided" });

    // The attested record is persisted in the education store…
    const submissions = useEducationProgress.getState().submissions;
    expect(submissions).toHaveLength(1);
    expect(submissions[0].document).toBe(MODEL_DOC);
    expect(submissions[0].attestation).toBe(ATTESTATION);
    expect(submissions[0].learnerId).toBe(learner.id);
    expect(submissions[0].tier).toBe("guided");

    // …and the assignment status advanced to submitted.
    expect(
      useInstitutionAdmin.getState().assignments[0].statuses[learner.id],
    ).toBe("submitted");

    // The history renders the stored record with copy affordances.
    expect(screen.getByText("Bracket")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy model document" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Copy attestation" })).toBeTruthy();
  });

  it("surfaces an attestation refusal verbatim and stores nothing", async () => {
    const { learner, assignment } = seedRosterAndAssignments();
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(MODEL_DOC)
      .mockRejectedValueOnce(
        new Error(
          "SUBMISSION_KEY_UNAVAILABLE: no institution signing key is available on this platform, so a verifiable attestation cannot be issued",
        ),
      );
    render(<StudentAssignmentsPanel invoke={invoke} />);

    fireEvent.change(screen.getByLabelText("Submitting as"), {
      target: { value: learner.id },
    });
    fireEvent.change(screen.getByLabelText("Assignment"), {
      target: { value: assignment.id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit with attestation" }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(screen.getByRole("alert").textContent).toMatch(/SUBMISSION_KEY_UNAVAILABLE/);

    // Nothing was stored and no status was advanced — the refusal is honest.
    expect(useEducationProgress.getState().submissions).toHaveLength(0);
    expect(
      useInstitutionAdmin.getState().assignments[0].statuses[learner.id],
    ).toBeUndefined();
    expect(screen.queryByText(/Submitted —/)).toBeNull();
  });

  it("requires a learner and an assignment before enabling submit", () => {
    const store = useInstitutionAdmin.getState();
    store.addLearner("Ada", "a@local", "student");
    store.addAssignment("Bracket", Date.now() + 86_400_000);
    render(<StudentAssignmentsPanel invoke={vi.fn()} />);
    const submit = screen.getByRole("button", { name: "Submit with attestation" });
    expect(submit).toHaveProperty("disabled", true);
  });
});

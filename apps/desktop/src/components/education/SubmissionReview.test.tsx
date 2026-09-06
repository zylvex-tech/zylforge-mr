import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SubmissionReview from "./SubmissionReview";

// The property under test throughout: an UNVERIFIED ratio must never be presented
// as a verified one. A lecturer acting on an unverified number is the failure mode
// this whole feature exists to prevent.

const DOC = '{"schema_version":3}';

const evaluation = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    tier: "guided",
    summary: {
      total_features: 4,
      human_authored: 2,
      ai_accepted: 0,
      ai_edited: 2,
      imported: 0,
      unrecorded: 0,
    },
    breaches: [],
    ai_share: 0.5,
    fully_attributed: true,
    compliant: true,
    ...over,
  });

afterEach(cleanup);

function fillDocument() {
  fireEvent.change(screen.getByTestId("document"), { target: { value: DOC } });
}

describe("SubmissionReview — trust before numbers", () => {
  it("marks a review with no attestation as UNVERIFIED and says why", async () => {
    const invoke = vi.fn().mockResolvedValue(evaluation());
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() => expect(screen.getByTestId("confidence")).toBeTruthy());
    const text = screen.getByTestId("confidence").textContent ?? "";
    expect(text).toContain("UNVERIFIED");
    expect(text).toContain("the student can edit the document");
    // Only the evaluation was requested; no verification was attempted.
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0][0]).toBe("submission_evaluate");
  });

  it("marks a review as verified only when the attestation verifies", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(evaluation())
      .mockResolvedValueOnce(JSON.stringify({ verdict: "valid", valid: true }));
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.change(screen.getByTestId("attestation"), { target: { value: "{}" } });
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() =>
      expect(screen.getByTestId("confidence").textContent).toContain("Verified"),
    );
    expect(invoke.mock.calls[1][0]).toBe("submission_verify");
  });

  it("distinguishes rewritten authorship from altered geometry", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(evaluation())
      .mockResolvedValueOnce(JSON.stringify({ verdict: "provenance_changed" }));
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.change(screen.getByTestId("attestation"), { target: { value: "{}" } });
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() =>
      expect(screen.getByTestId("confidence").textContent).toContain(
        "authorship record has been rewritten",
      ),
    );
  });

  it("treats an unreadable verdict as contradicted, never as verified", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(evaluation())
      .mockResolvedValueOnce("{ not json");
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.change(screen.getByTestId("attestation"), { target: { value: "{}" } });
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() => expect(screen.getByTestId("confidence")).toBeTruthy());
    expect(screen.getByTestId("confidence").textContent).not.toContain("Verified —");
    expect(screen.getByTestId("confidence").textContent).toContain("does not verify");
  });

  it("surfaces a missing signing key verbatim rather than reviewing anyway", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(evaluation())
      .mockRejectedValueOnce(new Error("SUBMISSION_KEY_UNAVAILABLE: no institution signing key"));
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.change(screen.getByTestId("attestation"), { target: { value: "{}" } });
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("SUBMISSION_KEY_UNAVAILABLE"),
    );
    expect(screen.queryByTestId("confidence")).toBeNull();
  });
});

describe("SubmissionReview — what the lecturer reads", () => {
  it("reports the assistance ratio and the per-origin breakdown", async () => {
    const invoke = vi.fn().mockResolvedValue(evaluation());
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() => expect(screen.getByTestId("ai-share")).toBeTruthy());
    expect(screen.getByTestId("ai-share").textContent).toContain("2 of 4 features");
    expect(screen.getByTestId("ai-share").textContent).toContain("50%");
    expect(screen.getByTestId("breakdown").textContent).toContain("Student authored");
  });

  it("calls the ratio incomplete when features carry no origin", async () => {
    const invoke = vi.fn().mockResolvedValue(
      evaluation({
        summary: {
          total_features: 4,
          human_authored: 1,
          ai_accepted: 1,
          ai_edited: 0,
          imported: 0,
          unrecorded: 2,
        },
        ai_share: 0.25,
        fully_attributed: false,
        compliant: false,
      }),
    );
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() => expect(screen.getByTestId("ai-share")).toBeTruthy());
    expect(screen.getByTestId("ai-share").textContent).toContain("incomplete");
    expect(screen.getByTestId("compliance").textContent).toContain("Not compliant");
  });

  it("lists each breaching feature by id with the reason", async () => {
    const invoke = vi.fn().mockResolvedValue(
      evaluation({
        tier: "locked",
        breaches: [
          {
            feature: "f-2",
            origin: "ai_proposed_accepted",
            reason: "origin ai_proposed_accepted is not permitted under the locked assist tier",
          },
        ],
        compliant: false,
      }),
    );
    render(<SubmissionReview invoke={invoke} />);
    fillDocument();
    fireEvent.click(screen.getByTestId("review"));

    await waitFor(() => expect(screen.getByTestId("breaches")).toBeTruthy());
    const text = screen.getByTestId("breaches").textContent ?? "";
    expect(text).toContain("f-2");
    expect(text).toContain("accepted unchanged");
    expect(text).toContain("locked assist tier");
  });

  it("describes each tier so the choice is not a bare enum", () => {
    render(<SubmissionReview invoke={vi.fn()} />);
    expect(screen.getByTestId("tier-describes").textContent).toContain("must edit what it proposes");
    fireEvent.change(screen.getByTestId("tier"), { target: { value: "locked" } });
    expect(screen.getByTestId("tier-describes").textContent).toContain("No AI contribution");
  });

  it("cannot review without a document, and clears a prior review when the tier changes", async () => {
    const invoke = vi.fn().mockResolvedValue(evaluation());
    render(<SubmissionReview invoke={invoke} />);
    expect(screen.getByTestId("review")).toHaveProperty("disabled", true);

    fillDocument();
    fireEvent.click(screen.getByTestId("review"));
    await waitFor(() => expect(screen.getByTestId("confidence")).toBeTruthy());

    fireEvent.change(screen.getByTestId("tier"), { target: { value: "locked" } });
    expect(screen.queryByTestId("confidence")).toBeNull();
  });
});

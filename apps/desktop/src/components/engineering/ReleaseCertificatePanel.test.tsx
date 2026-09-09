import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ReleaseCertificatePanel from "./ReleaseCertificatePanel";

// The properties under test: the verdict is the KERNEL's message, never composed
// here; and a null QR payload is an explicit unavailability notice, never an empty
// code that would scan as nothing.

const CERT = {
  version: 1,
  certificate_id: "cert-0001",
  project_id: "proj-bracket",
  model_fingerprint: "a".repeat(64),
  step_sha256: "b".repeat(64),
  step_bytes: 15374,
  approver: { user_id: "e.okafor", role: "engineer" },
  constraints: [{ quantity: "volume", verdict: "satisfied", value: 60000, unit: "mm3" }],
  issued_at: 1_757_000_000,
  public_key: "c".repeat(64),
  signature: "d".repeat(128),
};

function fillIssueForm() {
  fireEvent.change(screen.getByTestId("cert-id"), { target: { value: "cert-0001" } });
  fireEvent.change(screen.getByTestId("project-id"), { target: { value: "proj-bracket" } });
  fireEvent.change(screen.getByTestId("model-fingerprint"), { target: { value: "a".repeat(64) } });
  fireEvent.change(screen.getByTestId("step-path"), { target: { value: "C:/exports/bracket.step" } });
  fireEvent.change(screen.getByTestId("approver-id"), { target: { value: "e.okafor" } });
}

afterEach(cleanup);

describe("ReleaseCertificatePanel — issuing", () => {
  it("sends the typed request to the kernel and renders the issuance summary", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(JSON.stringify({ certificate: CERT, qr_payload: "ZFREL1\n…" }));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fillIssueForm();
    fireEvent.click(screen.getByTestId("issue"));

    await waitFor(() => expect(screen.getByTestId("issued-block")).toBeTruthy());
    const [cmd, args] = invoke.mock.calls[1];
    expect(cmd).toBe("release_issue_certificate");
    const request = (args as { request: Record<string, unknown> }).request;
    expect(request.certificate_id).toBe("cert-0001");
    expect(request.approver_role).toBe("engineer");
    expect(screen.getByTestId("issued-summary").textContent).toContain("e.okafor");
  });

  it("renders the QR payload when the kernel produced one", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(JSON.stringify({ certificate: CERT, qr_payload: "ZFREL1\ncert-0001" }));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fillIssueForm();
    fireEvent.click(screen.getByTestId("issue"));

    await waitFor(() => expect(screen.getByTestId("qr-payload")).toBeTruthy());
    expect(screen.getByTestId("qr-payload").textContent).toContain("ZFREL1");
    expect(screen.getByTestId("qr-summary").textContent).toContain("Ready to print");
  });

  it("says the QR form is unavailable and shows the JSON when qr_payload is null", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(JSON.stringify({ certificate: CERT, qr_payload: null }));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fillIssueForm();
    fireEvent.click(screen.getByTestId("issue"));

    await waitFor(() => expect(screen.getByTestId("issued-block")).toBeTruthy());
    const summary = screen.getByTestId("qr-summary").textContent ?? "";
    expect(summary).toContain("QR payload is unavailable");
    expect(summary).toContain("JSON certificate below is fully valid");
    // No empty code is rendered — an empty block that scans as nothing is the lie.
    expect(screen.queryByTestId("qr-payload")).toBeNull();
    expect(screen.getByTestId("certificate-json").textContent).toContain("cert-0001");
  });

  it("disables signing until every required field is present", () => {
    const invoke = vi.fn().mockResolvedValueOnce(null); // get_session_model_fingerprint
    render(<ReleaseCertificatePanel invoke={invoke} />);
    expect(screen.getByTestId("issue")).toHaveProperty("disabled", true);
    fillIssueForm();
    expect(screen.getByTestId("issue")).toHaveProperty("disabled", false);
  });

  it("surfaces a kernel refusal verbatim", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockRejectedValueOnce(new Error("RELEASE_KEY_UNAVAILABLE: no credential backend"));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fillIssueForm();
    fireEvent.click(screen.getByTestId("issue"));
    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("RELEASE_KEY_UNAVAILABLE"),
    );
  });
});

describe("ReleaseCertificatePanel — verifying", () => {
  it("shows the kernel's operator message, not a panel-composed label", async () => {
    const invoke = vi.fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(
      JSON.stringify({
        verdict: "step_file_mismatch",
        may_manufacture: false,
        operator_message: "DO NOT MACHINE — the certificate is genuine but this file is not the approved part.",
      }),
    );
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fireEvent.change(screen.getByTestId("verify-cert"), { target: { value: "{}" } });
    fireEvent.change(screen.getByTestId("verify-step"), { target: { value: "C:/p.step" } });
    fireEvent.click(screen.getByTestId("verify"));

    await waitFor(() => expect(screen.getByTestId("verdict")).toBeTruthy());
    expect(screen.getByTestId("verdict").textContent).toContain("DO NOT MACHINE");
    expect(screen.getByTestId("verdict").textContent).toContain("not the approved part");
  });

  it("styles a refusal as a failure and an approval as a pass", async () => {
    const good = vi.fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(
      JSON.stringify({ verdict: "authentic", may_manufacture: true, operator_message: "APPROVED — safe to machine." }),
    );
    const { unmount } = render(<ReleaseCertificatePanel invoke={good} />);
    fireEvent.change(screen.getByTestId("verify-cert"), { target: { value: "{}" } });
    fireEvent.change(screen.getByTestId("verify-step"), { target: { value: "C:/p.step" } });
    fireEvent.click(screen.getByTestId("verify"));
    await waitFor(() => expect(screen.getByTestId("verdict").className).toContain("right"));
    unmount();

    const bad = vi.fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(
      JSON.stringify({ verdict: "untrusted_signer", may_manufacture: false, operator_message: "DO NOT MACHINE" }),
    );
    render(<ReleaseCertificatePanel invoke={bad} />);
    fireEvent.change(screen.getByTestId("verify-cert"), { target: { value: "{}" } });
    fireEvent.change(screen.getByTestId("verify-step"), { target: { value: "C:/p.step" } });
    fireEvent.click(screen.getByTestId("verify"));
    await waitFor(() => expect(screen.getByTestId("verdict").className).toContain("wrong"));
  });
});

describe("ReleaseCertificatePanel — the public key", () => {
  it("displays the distributable key when requested", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(JSON.stringify({ public_key: "a".repeat(64), note: "distribute" }));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("show-public-key"));

    await waitFor(() => expect(screen.getByTestId("public-key")).toBeTruthy());
    expect(screen.getByTestId("public-key").textContent).toHaveLength(64);
    expect(screen.getByTestId("public-key-block").textContent).toContain("cannot produce one");
  });

  it("refuses to display a malformed key, saying so instead", async () => {
    const invoke = vi.fn()
      .mockResolvedValueOnce(null) // get_session_model_fingerprint
      .mockResolvedValueOnce(JSON.stringify({ public_key: "zz", note: "" }));
    render(<ReleaseCertificatePanel invoke={invoke} />);
    fireEvent.click(screen.getByTestId("show-public-key"));
    await waitFor(() =>
      expect(screen.getByTestId("failure").textContent).toContain("64 hex characters"),
    );
    expect(screen.queryByTestId("public-key")).toBeNull();
  });
});

// PassportPanel contract tests — Truth OS T3 surface honesty: the issued
// passport shows its kernel-measured claims and states its own boundary;
// verification surfaces the verdict verbatim; a pinned key is forwarded.

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import PassportPanel from "./PassportPanel";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
const ipc = vi.mocked(invoke);

const PASSPORT = {
  passport_id: "f2ea1c44-0000-4000-8000-000000000001",
  passport_version: 1,
  issued_at: "2026-11-02T10:00:00Z",
  model_fingerprint: "a".repeat(64),
  issuer_public_key_hex: "ab".repeat(32),
  signature: "cd".repeat(32),
  geometry_claims: [
    { kind: "volume_exact_mm3", value: 125678.76, tolerance: 1e-7 },
    { kind: "watertight", value: 1, tolerance: 0 },
  ],
  provenance: ["ExtrudeProfile:f-plate", "HoleBody:f-plate-bore"],
  gs1_digital_link: undefined,
};

beforeEach(() => {
  ipc.mockReset();
});
afterEach(cleanup);

describe("PassportPanel", () => {
  it("issues a passport and shows its kernel-measured claims", async () => {
    ipc.mockResolvedValueOnce(JSON.stringify(PASSPORT));
    render(<PassportPanel />);
    fireEvent.click(screen.getByTestId("passport-issue"));
    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith("passport_issue_for_session");
      expect(screen.getByText("Volume 125,678.76 mm³")).toBeTruthy();
      expect(screen.getByText("Watertight (closed shell)")).toBeTruthy();
      expect(screen.getByText(/2 provenance entries/)).toBeTruthy();
    });
    // The boundary statement is visible — a passport is not a compliance cert.
    expect(screen.getByText(/not material, process, or inspection/)).toBeTruthy();
  });

  it("issues to a .passport.json file", async () => {
    ipc.mockResolvedValueOnce(JSON.stringify(PASSPORT));
    render(<PassportPanel />);
    fireEvent.click(screen.getByTestId("passport-issue"));
    await waitFor(() => screen.getByText("Save to file (.passport.json)"));
    ipc.mockResolvedValueOnce("Wrote fabrication passport (812 bytes) to C:/exports/f2ea1c44.passport.json");
    fireEvent.click(screen.getByText("Save to file (.passport.json)"));
    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith("passport_issue_to_file", { path: "C:/exports/f2ea1c44.passport.json" });
      expect(screen.getByText(/812 bytes/)).toBeTruthy();
    });
  });

  it("verifies pasted passport JSON and shows the verdict verbatim", async () => {
    render(<PassportPanel />);
    const input = screen.getByLabelText("Passport JSON") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: JSON.stringify(PASSPORT) } });
    ipc.mockResolvedValueOnce(
      JSON.stringify({
        verdict: "authentic",
        passport_id: PASSPORT.passport_id,
        model_fingerprint: PASSPORT.model_fingerprint,
        issuer_public_key_hex: PASSPORT.issuer_public_key_hex,
        provenance_count: 2,
      }),
    );
    fireEvent.click(screen.getByTestId("passport-verify"));
    await waitFor(() => {
      const verdict = screen.getByTestId("passport-verdict").textContent ?? "";
      expect(verdict).toContain("AUTHENTIC");
      expect(ipc).toHaveBeenCalledWith(
        "passport_verify_json",
        expect.objectContaining({ pinnedKey: null }),
      );
    });
  });

  it("forwards a pinned key when the operator demands WHO discipline", async () => {
    render(<PassportPanel />);
    const input = screen.getByLabelText("Passport JSON") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: JSON.stringify(PASSPORT) } });
    const pin = screen.getByLabelText("Pinned issuer key") as HTMLInputElement;
    fireEvent.change(pin, { target: { value: "ab".repeat(32) } });
    ipc.mockResolvedValueOnce(
      JSON.stringify({
        verdict: "tampered",
        passport_id: PASSPORT.passport_id,
        model_fingerprint: PASSPORT.model_fingerprint,
        issuer_public_key_hex: "ff".repeat(32),
        provenance_count: 0,
      }),
    );
    fireEvent.click(screen.getByTestId("passport-verify"));
    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith(
        "passport_verify_json",
        expect.objectContaining({ pinnedKey: "ab".repeat(32) }),
      );
      const verdict = screen.getByTestId("passport-verdict").textContent ?? "";
      expect(verdict).toContain("TAMPERED");
    });
  });

  it("stamps an exported artifact with the session passport (Fabrication Contract)", async () => {
    render(<PassportPanel />);
    const path = screen.getByLabelText("Exported artifact path") as HTMLInputElement;
    fireEvent.change(path, { target: { value: "C:/exports/bracket.step" } });
    const gs1 = screen.getByLabelText("GS1 Digital Link") as HTMLInputElement;
    fireEvent.change(gs1, { target: { value: "https://gs1.example/01/09506000134352" } });
    ipc.mockResolvedValueOnce(
      "Stamped C:/exports/bracket.step (step 15374 bytes, sha256 5ef9d90cf8f90fc9) — passport f2ea1c44 written to C:/exports/bracket.passport.json; DXF 999 provenance comments embedded",
    );
    fireEvent.click(screen.getByRole("button", { name: "Stamp artifact with passport" }));
    await waitFor(() => {
      expect(ipc).toHaveBeenCalledWith(
        "passport_stamp_artifact",
        expect.objectContaining({
          artifactPath: "C:/exports/bracket.step",
          gs1: "https://gs1.example/01/09506000134352",
        }),
      );
      expect(screen.getByText(/DXF 999 provenance/)).toBeTruthy();
    });
  });

  it("surfaces kernel refusals verbatim (no active body)", async () => {
    render(<PassportPanel />);
    ipc.mockRejectedValueOnce("PASSPORT_NO_BODY: the session has no active body to passport");
    fireEvent.click(screen.getByTestId("passport-issue"));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("PASSPORT_NO_BODY");
    });
  });
});

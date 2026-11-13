import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ReleaseNotes from "./ReleaseNotes";
import { RELEASE_NOTES } from "../../domain/generatedReleaseNotes";

afterEach(cleanup);

describe("ReleaseNotes - git-derived, no invented claims", () => {
  it("renders the version and real commit statistics", () => {
    render(<ReleaseNotes />);
    expect(screen.getByText(/v0\.1\.0 — initial release/)).toBeTruthy();
    expect(screen.getByText(new RegExp(`${RELEASE_NOTES.totalCommits} commits`))).toBeTruthy();
    expect(
      screen.getByText(new RegExp(`${RELEASE_NOTES.fixSubjects.length} fixes`)),
    ).toBeTruthy();
  });

  it("the full histories render every generated subject, and nothing else", () => {
    render(<ReleaseNotes />);
    const features = screen.getByTestId("feature-history");
    expect(features.querySelectorAll("li").length).toBe(RELEASE_NOTES.featureSubjects.length);
    const fixes = screen.getByTestId("fix-history");
    expect(fixes.querySelectorAll("li").length).toBe(RELEASE_NOTES.fixSubjects.length);
  });

  it("every generated feature subject is a real feat-style commit subject", () => {
    for (const subject of RELEASE_NOTES.featureSubjects) {
      expect(subject, `not a feature subject: ${subject}`).toMatch(/^feat(\(|:)/i);
    }
    for (const subject of RELEASE_NOTES.fixSubjects) {
      expect(subject, `not a fix subject: ${subject}`).toMatch(/^fix(\(|:)/i);
    }
  });

  it("groups the features into named areas with counts", () => {
    render(<ReleaseNotes />);
    expect(screen.getAllByText(/Approval-gated execution/).length).toBeGreaterThan(0);
  });
});

// curves tests — the frontend contract mirrors the kernel's typed refusals.

import { describe, expect, it } from "vitest";
import { validateHelixRequest } from "./curves";

describe("validateHelixRequest", () => {
  const base = { radius_mm: 10, pitch_mm: 2, height_mm: 30, points_per_rev: 12 };

  it("accepts the thread feature's density", () => {
    expect(validateHelixRequest(base)).toEqual([]);
  });

  it("refuses non-positive geometry, naming each parameter", () => {
    expect(validateHelixRequest({ ...base, radius_mm: 0 })).toEqual([
      "The helix radius must be a positive number.",
    ]);
    expect(validateHelixRequest({ ...base, pitch_mm: -2 })).toEqual([
      "The helix pitch must be a positive number.",
    ]);
    expect(validateHelixRequest({ ...base, height_mm: 0 })).toEqual([
      "The helix height must be a positive number.",
    ]);
  });

  it("refuses densities outside the kernel's 4..=256 band", () => {
    expect(validateHelixRequest({ ...base, points_per_rev: 2 })[0]).toContain("4 to 256");
    expect(validateHelixRequest({ ...base, points_per_rev: 1000 })[0]).toContain("4 to 256");
    expect(validateHelixRequest({ ...base, points_per_rev: 12.5 })[0]).toContain("integer");
  });
});

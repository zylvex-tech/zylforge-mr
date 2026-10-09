import { describe, expect, it } from "vitest";
import {
  DATUM_PLANES,
  PRINCIPAL_DATUMS,
  isDatumId,
  isDatumPlaneId,
  datumById,
} from "./datums";

/**
 * D1.5 — the frontend datum mirror must agree with the kernel's constants
 * one-for-one: same ids, same names, same normals. The kernel is the geometric
 * authority; this file pins the frontend mirror to it.
 */
describe("principal datum mirror (frontend authority for display)", () => {
  it("contains exactly the seven kernel datums with kernel-matching ids", () => {
    expect(PRINCIPAL_DATUMS.map((d) => d.id)).toEqual([
      "datum-origin",
      "datum-plane-xy",
      "datum-plane-xz",
      "datum-plane-yz",
      "datum-axis-x",
      "datum-axis-y",
      "datum-axis-z",
    ]);
  });

  it("datum planes carry the kernel-matching normals", () => {
    // Order matters: XY then XZ then YZ, normals +Z, -Y, +X (right-handed).
    expect(DATUM_PLANES.map((p) => [p.id, p.normal])).toEqual([
      ["datum-plane-xy", [0, 0, 1]],
      ["datum-plane-xz", [0, -1, 0]],
      ["datum-plane-yz", [1, 0, 0]],
    ]);
  });

  it("predicates agree with the datum table", () => {
    expect(isDatumId("datum-origin")).toBe(true);
    expect(isDatumId("datum-axis-z")).toBe(true);
    expect(isDatumId("sketch-1")).toBe(false);
    expect(isDatumPlaneId("datum-plane-xz")).toBe(true);
    expect(isDatumPlaneId("datum-axis-x")).toBe(false);
    expect(datumById("datum-plane-xy")?.name).toBe("XY Plane");
  });
});

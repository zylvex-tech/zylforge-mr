/**
 * D1.5 — the principal datum/reference system, frontend mirror.
 *
 * Ids, names and orientations are the FRONTEND AUTHORITY for display, matching
 * the kernel's `model::datum` constants one-for-one (the kernel remains the
 * geometric authority; these constants describe the same deterministic virtual
 * datums so the UI never invents or re-spells them).
 *
 * On the XY sketch view, planes and axes project honestly:
 *   - the XY plane IS the sketch plane;
 *   - the XZ plane intersects the XY plane along the X axis;
 *   - the YZ plane intersects the XY plane along the Y axis;
 *   - the Z axis projects to the sketch origin point.
 */

export type Point3 = [number, number, number];

export type DatumPlaneId = "datum-plane-xy" | "datum-plane-xz" | "datum-plane-yz";
export type DatumAxisId = "datum-axis-x" | "datum-axis-y" | "datum-axis-z";
export type DatumId =
  | "datum-origin"
  | DatumPlaneId
  | DatumAxisId;

export type DatumEntry = {
  id: DatumId;
  name: string;
  kind: "origin" | "plane" | "axis";
  /** Unit normal — planes only. */
  normal?: Point3;
  /** Unit direction — axes only. */
  direction?: Point3;
};

export const DATUM_ORIGIN_ID: DatumId = "datum-origin";
export const DATUM_PLANE_XY_ID: DatumPlaneId = "datum-plane-xy";
export const DATUM_PLANE_XZ_ID: DatumPlaneId = "datum-plane-xz";
export const DATUM_PLANE_YZ_ID: DatumPlaneId = "datum-plane-yz";
export const DATUM_AXIS_X_ID: DatumAxisId = "datum-axis-x";
export const DATUM_AXIS_Y_ID: DatumAxisId = "datum-axis-y";
export const DATUM_AXIS_Z_ID: DatumAxisId = "datum-axis-z";

/** The seven principal datums, in canonical (tree-display) order. */
export const PRINCIPAL_DATUMS: readonly DatumEntry[] = [
  { id: DATUM_ORIGIN_ID, name: "Origin", kind: "origin" },
  { id: DATUM_PLANE_XY_ID, name: "XY Plane", kind: "plane", normal: [0, 0, 1] },
  { id: DATUM_PLANE_XZ_ID, name: "XZ Plane", kind: "plane", normal: [0, -1, 0] },
  { id: DATUM_PLANE_YZ_ID, name: "YZ Plane", kind: "plane", normal: [1, 0, 0] },
  { id: DATUM_AXIS_X_ID, name: "X Axis", kind: "axis", direction: [1, 0, 0] },
  { id: DATUM_AXIS_Y_ID, name: "Y Axis", kind: "axis", direction: [0, 1, 0] },
  { id: DATUM_AXIS_Z_ID, name: "Z Axis", kind: "axis", direction: [0, 0, 1] },
];

/** The three principal PLANES with their (kernel-matching) normals. */
export const DATUM_PLANES: ReadonlyArray<{
  id: DatumPlaneId;
  name: string;
  normal: Point3;
}> = PRINCIPAL_DATUMS.filter((d) => d.kind === "plane").map((d) => ({
  id: d.id as DatumPlaneId,
  name: d.name,
  normal: d.normal as Point3,
}));

/** TRUE when the id names a principal datum (origin, plane, or axis). */
export function isDatumId(id: string): boolean {
  return PRINCIPAL_DATUMS.some((d) => d.id === id);
}

/** TRUE when the id names one of the three principal PLANES. */
export function isDatumPlaneId(id: string): boolean {
  return (
    id === DATUM_PLANE_XY_ID || id === DATUM_PLANE_XZ_ID || id === DATUM_PLANE_YZ_ID
  );
}

/** The datum entry for an id, or undefined. */
export function datumById(id: string): DatumEntry | undefined {
  return PRINCIPAL_DATUMS.find((d) => d.id === id);
}

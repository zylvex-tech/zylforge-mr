// Modelling operations — the frontend half of the parametric authoring surface.
//
// Pipeline position:
//   authored parameters → `plan_modelling_operation` (KERNEL BINDS) →
//   **user APPROVES** → `execute_geometry_operation` → real measured geometry.
//
// `geometryOperation.ts` covers the natural-language primitive path. This module
// covers the four operations whose parameters cannot be expressed as a sentence: an
// extrusion carries a profile, a blend carries an edge selection, a boolean names
// the feature supplying its tool body.
//
// This file is pure. It builds and validates request payloads and mirrors the
// kernel's own validation so the UI can refuse impossible input before a round
// trip — but the kernel validates again at the native boundary and its answer is
// authoritative. Nothing here mints a hash or a token; those come from Rust.

/** Minimum points for a closed polygon profile — mirrors the kernel constant. */
export const MIN_PROFILE_POINTS = 3;
/** Upper bound on profile complexity — mirrors the kernel constant. */
export const MAX_PROFILE_POINTS = 10_000;

export type Point3 = [number, number, number];

/** A closed planar sketch profile, matching the Rust `ProfileValue` wire shape. */
export type ProfileValue =
  | { profile: "polygon"; points_mm: Point3[] }
  | { profile: "circle"; r_mm: number; normal: Point3; center_mm: Point3 }
  | { profile: "ellipse"; a_mm: number; b_mm: number; normal: Point3; center_mm: Point3 }
  | { profile: "spline"; control_points_mm: Point3[]; degree?: number; knots?: number[]; weights?: number[] };

/**
 * A durable edge selection, matching the Rust `EdgeSetValue`.
 *
 * There is deliberately no id-based variant: kernel topology ids are transient and
 * must never be persisted as an engineering reference, so an authored selection is
 * always geometric. "Round the top face" is expressed as `at_z`.
 */
export type EdgeSetValue =
  | { edges: "all" }
  | { edges: "at_z"; z_mm: number; tol_mm: number };

export type BooleanKind = "union" | "subtract" | "intersect";

/** The modelling operations, matching the Rust `PlannedOperation` variants. */
export type ModellingOperation =
  /**
   * `plane_feature` (CAD-013) names the work plane the profile was drawn on.
   * When present the `profile` sent here is PLANE-LOCAL (2D sketch
   * coordinates) and the kernel bakes it onto that plane when the operation is
   * planned — the approved, executed and persisted geometry are then all in
   * model space. Absent, the profile is already model coordinates, which is
   * every operation written before CAD-013.
   */
  | { op: "extrude_profile"; profile: ProfileValue; vector_mm: Point3; plane_feature?: string }
  | { op: "boolean_active"; kind: BooleanKind; tool_feature: string }
  /** A profile-bound material removal from one persisted target feature. */
  | {
      op: "cut_extrude";
      target_feature: string;
      profile: ProfileValue;
      vector_mm: Point3;
      /** CAD-013: see `extrude_profile.plane_feature`. */
      plane_feature?: string;
    }
  | { op: "fillet_active"; radius_mm: number; edges: EdgeSetValue }
  | { op: "chamfer_active"; distance_mm: number; edges: EdgeSetValue }
  | { op: "loft_active"; sections: ProfileValue[]; ruled: boolean }
  | { op: "sweep_active"; profile: ProfileValue; spine_points_mm: Point3[] }
  /** D3 (SURF-002): the sweep counterpart whose spine is a 3D B-spline
   *  through the points (kernel NotAKnot curve) instead of polyline segments.
   *  Collinear spines are refused by the kernel — use sweep_active for runs. */
  | { op: "sweep_spline"; profile: ProfileValue; spine_points_mm: Point3[] }
  | {
      op: "revolve_active";
      profile: ProfileValue;
      axis_origin: Point3;
      axis_direction: Point3;
      angle_rad: number;
    }
  /** The revolve counterpart of `cut_extrude`: revolve the profile, subtract from one named target. */
  | {
      op: "revolve_cut";
      target_feature: string;
      profile: ProfileValue;
      axis_origin: Point3;
      axis_direction: Point3;
      angle_rad: number;
    }
  /** The sweep counterpart of `cut_extrude`: sweep the profile, subtract from one named target. */
  | {
      op: "sweep_cut";
      target_feature: string;
      profile: ProfileValue;
      spine_points_mm: Point3[];
    }
  /** The loft counterpart of `cut_extrude`: loft the sections, subtract from one named target. */
  | {
      op: "loft_cut";
      target_feature: string;
      sections: ProfileValue[];
      ruled: boolean;
    }
  /** PART-022: rib — extrude the profile to its thickness and union with the named target. */
  | {
      op: "rib_active";
      target_feature: string;
      profile: ProfileValue;
      vector_mm: Point3;
    }
  /** PART-023: web — a rib network; each profile is extruded and unioned in sequence. */
  | {
      op: "web_active";
      target_feature: string;
      profiles: ProfileValue[];
      vector_mm: Point3;
    }
  /** PART-017: helical thread RIDGE representation unioned with the named target. */
  | {
      op: "helical_thread";
      target_feature: string;
      radius_mm: number;
      pitch_mm: number;
      height_mm: number;
      ridge_depth_mm: number;
    }
  /** PART-006: the wedge primitive — right-triangle prism composed from the validated extrude path. */
  | {
      op: "create_wedge";
      dx_mm: number;
      dy_mm: number;
      dz_mm: number;
    }
  /** AERO-004: a NACA four-digit airfoil section, generated from the
   *  deterministic four-digit formula and extruded `span_mm` along +Z. The
   *  kernel refuses out-of-range parameters instead of clamping them. */
  | {
      op: "create_naca_airfoil";
      thickness_pct: number;
      camber_pct: number;
      camber_position_pct: number;
      chord_mm: number;
      span_mm: number;
      points_per_surface: number;
    }
  /** AERO-004: a NACA five-digit standard-camber section. The camber station
   *  must be one of the published 5/10/15/20/25 percent stations. */
  | {
      op: "create_naca5_digit_airfoil";
      design_lift_coefficient: number;
      camber_position_pct: number;
      thickness_pct: number;
      chord_mm: number;
      span_mm: number;
      points_per_surface: number;
    }
  /** AERO-004: a two-station wing — root and tip NACA four-digit sections
   *  lofted along Z. Each station carries its own chord and section. */
  | {
      op: "create_wing";
      root_thickness_pct: number;
      root_camber_pct: number;
      root_camber_position_pct: number;
      root_chord_mm: number;
      tip_thickness_pct: number;
      tip_camber_pct: number;
      tip_camber_position_pct: number;
      tip_chord_mm: number;
      span_mm: number;
      points_per_surface: number;
      ruled: boolean;
    }
  /** AERO-004: a section imported from a `.dat` file, built as a normal
   *  polygon extrusion. The panel plans this as `extrude_profile`, so the
   *  kernel stores the real extrude it builds. */
  | { op: "extrude_imported_airfoil"; points_mm: Point3[]; span_mm: number }
  // Tier 1 modelling operations
  | {
      op: "hole_active";
      position: Point3;
      direction: Point3;
      radius_mm: number;
      depth_mm: number;
      /** Ignore `depth_mm`; the kernel derives the tool depth from the target body so the hole exits the far side. */
      through_all?: boolean;
    }
  | { op: "shell_active"; thickness_mm: number; open_face_ids: number[] }
  | { op: "rect_pattern_active"; direction_1: Point3; count_1: number; spacing_1_mm: number; direction_2?: Point3; count_2?: number; spacing_2_mm?: number }
  | { op: "circ_pattern_active"; axis_origin: Point3; axis_direction: Point3; count: number; angle_rad: number }
  | {
      op: "mirror_active";
      plane_origin: Point3;
      plane_normal: Point3;
      /** CAD-013: when set, the plane coordinates were resolved from this work plane's frame. */
      plane_feature?: string;
    }
  | {
      /**
       * CAD-013: an offset plane also carries the signed `offset_mm` it sits at
       * and the `support_plane` it is measured from (absent = the base XY
       * plane). Both are absent for a free-form plane, which is what every
       * pre-CAD-013 operation holds. The kernel derives `origin`/`normal` from
       * them and re-derives them on every regeneration, so what the user sees
       * is checked rather than trusted.
       */
      op: "create_work_plane";
      origin: Point3;
      normal: Point3;
      offset_mm?: number;
      support_plane?: string;
    }
  | { op: "create_work_axis"; origin: Point3; direction: Point3 }
  // Tier 2 modelling operations
  | { op: "create_sphere"; r_mm: number }
  | { op: "create_cone"; r1_mm: number; r2_mm: number; h_mm: number }
  | { op: "create_torus"; r_major_mm: number; r_minor_mm: number }
  | { op: "create_box"; dx_mm: number; dy_mm: number; dz_mm: number }
  | { op: "create_cylinder"; r_mm: number; h_mm: number }
  | { op: "scale_active"; factor: number }
  | { op: "rotate_active"; axis_origin: Point3; axis_direction: Point3; angle_rad: number }
  | { op: "offset_active"; offset_mm: number }
  | { op: "sew_active"; tolerance_mm: number }
  | { op: "clean_active" }
  | { op: "draft_angle"; face_ids: number[]; angle_rad: number; pull_direction: Point3 }
  | {
      /** D2-E (PART-028): split one named body into two pieces with a plane.
       *  piece_a is the positive-normal side, piece_b the negative side. */
      op: "split_body";
      target_feature: string;
      plane_origin: Point3;
      plane_normal: Point3;
    }
  | {
      /** D2-F (PART-036): pattern one named body along a 3D path — one
       *  translated copy per path point (first = original), unioned. */
      op: "path_pattern_active";
      target_feature: string;
      path_points_mm: Point3[];
    }
  /** DIRECT-002: push/pull every planar face lying on the named plane by a
   *  signed distance. The plane is the durable selector (never a TShape id). */
  | {
      op: "offset_face";
      plane_point_mm: Point3;
      plane_normal_mm: Point3;
      tol_mm: number;
      distance_mm: number;
    }
  /** D3 (FREEFORM): watertight B-spline tube through a u×v row-major grid
   *  (`points_mm[i * v + j]`). U is periodic only when `u_periodic` is set. */
  | {
      op: "bspline_solid";
      u: number;
      v: number;
      u_periodic: boolean;
      points_mm: Point3[];
    };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPoint3(value: unknown): value is Point3 {
  return Array.isArray(value) && value.length === 3 && value.every(isFiniteNumber);
}

/**
 * The attachment half of CAD-013: a profile may name a work plane, and the
 * kernel refuses an empty name the same way it refuses a dangling reference —
 * an attachment that says nothing must not be written as if it said something.
 */
function validatePlaneAttachment(planeFeature: string | undefined): string[] {
  if (planeFeature === undefined) return [];
  if (typeof planeFeature !== "string" || planeFeature.trim() === "") {
    return ["Choose a work plane to draw on, or clear the plane to draw in model space."];
  }
  return [];
}

/**
 * The derivation half of CAD-013, mirroring the kernel's refusal rules so the
 * panel can explain the problem before an IPC round-trip: an offset without a
 * finite value, a support without an offset, or an offset with neither support
 * recorded nor a base plane to fall back to.
 */
function validateOffsetDerivation(operation: {
  offset_mm?: number;
  support_plane?: string;
}): string[] {
  const problems: string[] = [];
  const hasOffset = operation.offset_mm !== undefined;
  const hasSupport = operation.support_plane !== undefined;

  if (hasSupport && !hasOffset) {
    problems.push(
      "A work plane measured from another plane also needs the offset it sits at.",
    );
  }
  if (hasOffset && !isFiniteNumber(operation.offset_mm)) {
    problems.push("The offset must be a finite number of millimetres.");
  }
  if (hasSupport) {
    const support = operation.support_plane;
    if (typeof support !== "string" || support.trim() === "") {
      problems.push("Choose the plane this offset is measured from.");
    }
  }
  return problems;
}

/**
 * Validate an authored operation, returning a list of human-readable problems.
 * Empty means "the kernel will accept the shape of this request" — not that the
 * geometry will succeed, which only OCCT can decide.
 */
export function validateModellingOperation(operation: ModellingOperation): string[] {
  const problems: string[] = [];

  switch (operation.op) {
    case "extrude_profile": {
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.vector_mm)) {
        problems.push("The extrusion direction needs three finite numbers.");
      } else {
        const [x, y, z] = operation.vector_mm;
        const length = Math.sqrt(x * x + y * y + z * z);
        if (length < 0.01) {
          problems.push("The extrusion distance must be at least 0.01 mm.");
        }
      }
      problems.push(...validatePlaneAttachment(operation.plane_feature));
      break;
    }
    case "boolean_active": {
      if (operation.tool_feature.trim() === "") {
        problems.push("Choose the feature whose body is used as the cutting tool.");
      }
      break;
    }
    case "cut_extrude": {
      if (operation.target_feature.trim() === "") {
        problems.push("Choose the target feature whose body receives the cut.");
      }
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.vector_mm)) {
        problems.push("The cut direction needs three finite numbers.");
      } else {
        const [x, y, z] = operation.vector_mm;
        if (Math.sqrt(x * x + y * y + z * z) < 0.01) {
          problems.push("The cut depth must be at least 0.01 mm.");
        }
      }
      problems.push(...validatePlaneAttachment(operation.plane_feature));
      break;
    }
    case "fillet_active":
    case "chamfer_active": {
      const size =
        operation.op === "fillet_active" ? operation.radius_mm : operation.distance_mm;
      const label = operation.op === "fillet_active" ? "radius" : "distance";
      if (!isFiniteNumber(size) || size < 0.01) {
        problems.push(`The ${label} must be at least 0.01 mm.`);
      }
      problems.push(...validateEdgeSet(operation.edges));
      break;
    }
    case "loft_active": {
      if (operation.sections.length < 2) {
        problems.push("A loft needs at least 2 cross-sections.");
      }
      for (let i = 0; i < operation.sections.length; i += 1) {
        const sectionProblems = validateProfile(operation.sections[i]);
        for (const p of sectionProblems) {
          problems.push(`Section ${i + 1}: ${p}`);
        }
      }
      break;
    }
    case "sweep_active": {
      problems.push(...validateProfile(operation.profile));
      if (operation.spine_points_mm.length < 2) {
        problems.push("A sweep spine needs at least 2 points.");
      }
      if (!operation.spine_points_mm.every(isPoint3)) {
        problems.push("Every spine point needs three finite coordinates.");
      }
      break;
    }
    case "sweep_spline": {
      problems.push(...validateProfile(operation.profile));
      if (operation.spine_points_mm.length < 2) {
        problems.push("A spline sweep spine needs at least 2 points.");
      }
      if (!operation.spine_points_mm.every(isPoint3)) {
        problems.push("Every spine point needs three finite coordinates.");
      }
      break;
    }
    case "revolve_active": {
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.axis_origin)) {
        problems.push("The axis origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.axis_direction)) {
        problems.push("The axis direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.axis_direction;
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length < 0.01) {
          problems.push("The axis direction must not be zero-length.");
        }
      }
      if (!isFiniteNumber(operation.angle_rad) || operation.angle_rad <= 0) {
        problems.push("The revolve angle must be a positive number (in radians).");
      }
      break;
    }
    case "revolve_cut": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A revolve-cut must name the target body feature it cuts.");
      }
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.axis_origin)) {
        problems.push("The axis origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.axis_direction)) {
        problems.push("The axis direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.axis_direction;
        const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length < 0.01) {
          problems.push("The axis direction must not be zero-length.");
        }
      }
      if (!isFiniteNumber(operation.angle_rad) || operation.angle_rad <= 0) {
        problems.push("The revolve-cut angle must be a positive number (in radians).");
      }
      break;
    }
    case "sweep_cut": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A sweep-cut must name the target body feature it cuts.");
      }
      problems.push(...validateProfile(operation.profile));
      if (!Array.isArray(operation.spine_points_mm) || operation.spine_points_mm.length < 2) {
        problems.push("A sweep-cut needs at least two spine points.");
      } else if (operation.spine_points_mm.some((p) => !isPoint3(p))) {
        problems.push("Every spine point needs three finite coordinates.");
      }
      break;
    }
    case "loft_cut": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A loft-cut must name the target body feature it cuts.");
      }
      if (!Array.isArray(operation.sections) || operation.sections.length < 2) {
        problems.push("A loft-cut needs at least two cross-sections.");
      } else {
        operation.sections.forEach((section, i) => {
          problems.push(...validateProfile(section).map((p) => `section ${i + 1}: ${p}`));
        });
      }
      if (typeof operation.ruled !== "boolean") {
        problems.push("The loft-cut ruled flag must be a boolean.");
      }
      break;
    }
    case "helical_thread": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A thread must name the target body feature it reinforces.");
      }
      for (const [name, value] of [
        ["radius", operation.radius_mm],
        ["pitch", operation.pitch_mm],
        ["height", operation.height_mm],
      ] as const) {
        if (!isFiniteNumber(value) || value <= 0) {
          problems.push(`The thread ${name} must be a positive finite number.`);
        }
      }
      if (!isFiniteNumber(operation.ridge_depth_mm) || operation.ridge_depth_mm < 0) {
        problems.push("The thread ridge depth must be a non-negative finite number.");
      }
      break;
    }
    case "rib_active": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A rib must name the target body feature it reinforces.");
      }
      problems.push(...validateProfile(operation.profile));
      if (!isPoint3(operation.vector_mm)) {
        problems.push("The rib thickness vector needs three finite numbers.");
      } else {
        const [vx, vy, vz] = operation.vector_mm;
        const length = Math.sqrt(vx * vx + vy * vy + vz * vz);
        if (length < 0.01) {
          problems.push("The rib thickness vector must not be zero-length.");
        }
      }
      break;
    }
    case "web_active": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A web must name the target body feature it reinforces.");
      }
      if (!Array.isArray(operation.profiles) || operation.profiles.length === 0) {
        problems.push("A web needs at least one rib profile.");
      } else {
        operation.profiles.forEach((p, i) => {
          problems.push(...validateProfile(p).map((q) => `profile ${i + 1}: ${q}`));
        });
      }
      if (!isPoint3(operation.vector_mm)) {
        problems.push("The web thickness vector needs three finite numbers.");
      } else {
        const [vx, vy, vz] = operation.vector_mm;
        const length = Math.sqrt(vx * vx + vy * vy + vz * vz);
        if (length < 0.01) {
          problems.push("The web thickness vector must not be zero-length.");
        }
      }
      break;
    }
    case "create_wedge": {
      const dims = [
        ["length (X leg)", operation.dx_mm],
        ["width (Y leg)", operation.dy_mm],
        ["height (Z extrude)", operation.dz_mm],
      ] as const;
      for (const [name, value] of dims) {
        if (!isFiniteNumber(value) || value <= 0) {
          problems.push(`The wedge ${name} must be a positive finite number.`);
        }
      }
      break;
    }
    case "create_naca_airfoil": {
      // Mirrors the kernel's four-digit policy; the kernel validates again at
      // the native boundary and its answer is authoritative.
      if (!isFiniteNumber(operation.thickness_pct) || operation.thickness_pct <= 0 || operation.thickness_pct > 40) {
        problems.push("The airfoil thickness must be in (0, 40] percent of chord.");
      }
      if (!isFiniteNumber(operation.camber_pct) || operation.camber_pct < 0 || operation.camber_pct > 9) {
        problems.push("The airfoil camber must be in [0, 9] percent of chord.");
      }
      if (operation.camber_pct > 0 && (!isFiniteNumber(operation.camber_position_pct) || operation.camber_position_pct <= 0 || operation.camber_position_pct >= 100)) {
        problems.push("A cambered airfoil needs its maximum camber strictly between 0 and 100% of chord.");
      }
      if (!isFiniteNumber(operation.chord_mm) || operation.chord_mm <= 0) {
        problems.push("The airfoil chord must be a positive finite number.");
      }
      if (!isFiniteNumber(operation.span_mm) || operation.span_mm <= 0) {
        problems.push("The airfoil span must be a positive finite number.");
      }
      if (!Number.isInteger(operation.points_per_surface) || operation.points_per_surface < 8 || operation.points_per_surface > 400) {
        problems.push("The airfoil needs 8 to 400 chordwise points per surface.");
      }
      break;
    }
    case "create_naca5_digit_airfoil": {
      if (!isFiniteNumber(operation.design_lift_coefficient) || operation.design_lift_coefficient <= 0 || operation.design_lift_coefficient > 0.9) {
        problems.push("The design lift coefficient must be in (0, 0.9].");
      }
      if (![5, 10, 15, 20, 25].includes(operation.camber_position_pct)) {
        problems.push("Standard five-digit camber positions are 5, 10, 15, 20 or 25% of chord.");
      }
      if (!isFiniteNumber(operation.thickness_pct) || operation.thickness_pct <= 0 || operation.thickness_pct > 40) {
        problems.push("The airfoil thickness must be in (0, 40] percent of chord.");
      }
      if (!isFiniteNumber(operation.chord_mm) || operation.chord_mm <= 0) {
        problems.push("The airfoil chord must be a positive finite number.");
      }
      if (!isFiniteNumber(operation.span_mm) || operation.span_mm <= 0) {
        problems.push("The airfoil span must be a positive finite number.");
      }
      if (!Number.isInteger(operation.points_per_surface) || operation.points_per_surface < 8 || operation.points_per_surface > 400) {
        problems.push("The airfoil needs 8 to 400 chordwise points per surface.");
      }
      break;
    }
    case "create_wing": {
      const stations = [
        ["root", operation.root_thickness_pct, operation.root_camber_pct, operation.root_camber_position_pct, operation.root_chord_mm],
        ["tip", operation.tip_thickness_pct, operation.tip_camber_pct, operation.tip_camber_position_pct, operation.tip_chord_mm],
      ] as const;
      for (const [name, thickness, camber, camberPosition, chord] of stations) {
        if (!isFiniteNumber(thickness) || thickness <= 0 || thickness > 40) {
          problems.push(`The ${name} thickness must be in (0, 40] percent of chord.`);
        }
        if (!isFiniteNumber(camber) || camber < 0 || camber > 9) {
          problems.push(`The ${name} camber must be in [0, 9] percent of chord.`);
        }
        if (camber > 0 && (!isFiniteNumber(camberPosition) || camberPosition <= 0 || camberPosition >= 100)) {
          problems.push(`The ${name} camber position must be strictly between 0 and 100% of chord.`);
        }
        if (!isFiniteNumber(chord) || chord <= 0) {
          problems.push(`The ${name} chord must be a positive finite number.`);
        }
      }
      if (!isFiniteNumber(operation.span_mm) || operation.span_mm <= 0) {
        problems.push("The wing span must be a positive finite number.");
      }
      if (!Number.isInteger(operation.points_per_surface) || operation.points_per_surface < 8 || operation.points_per_surface > 400) {
        problems.push("The wing needs 8 to 400 chordwise points per surface.");
      }
      if (typeof operation.ruled !== "boolean") {
        problems.push("The wing ruled flag must be a boolean.");
      }
      break;
    }
    case "extrude_imported_airfoil": {
      if (!Array.isArray(operation.points_mm)) {
        problems.push("Import a .dat section before planning this extrusion.");
      } else {
        problems.push(...validateProfile({ profile: "polygon", points_mm: operation.points_mm }));
      }
      if (!isFiniteNumber(operation.span_mm) || operation.span_mm <= 0) {
        problems.push("The imported section span must be a positive finite number.");
      }
      break;
    }
    // Tier 1 modelling operations validation
    case "hole_active": {
      if (!isPoint3(operation.position)) {
        problems.push("The hole position needs three finite coordinates.");
      }
      if (!isPoint3(operation.direction)) {
        problems.push("The hole direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.direction;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The hole direction must not be zero-length.");
        }
      }
      if (!isFiniteNumber(operation.radius_mm) || operation.radius_mm <= 0) {
        problems.push("The hole radius must be a positive number.");
      }
      // Depth is only consumed by a blind hole; through-all derives it from
      // the target body on the kernel side.
      if (!operation.through_all && (!isFiniteNumber(operation.depth_mm) || operation.depth_mm <= 0)) {
        problems.push("The hole depth must be a positive number.");
      }
      break;
    }
    case "shell_active": {
      if (!isFiniteNumber(operation.thickness_mm) || operation.thickness_mm <= 0) {
        problems.push("The shell thickness must be a positive number.");
      }
      break;
    }
    case "rect_pattern_active": {
      if (!isPoint3(operation.direction_1)) {
        problems.push("Direction 1 needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.direction_1;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("Direction 1 must not be zero-length.");
        }
      }
      if (!Number.isInteger(operation.count_1) || operation.count_1 < 1) {
        problems.push("Count 1 must be an integer of at least 1.");
      }
      if (!isFiniteNumber(operation.spacing_1_mm) || operation.spacing_1_mm <= 0) {
        problems.push("Spacing 1 must be a positive number.");
      }
      if (operation.direction_2 !== undefined) {
        if (!isPoint3(operation.direction_2)) {
          problems.push("Direction 2 needs three finite numbers.");
        } else {
          const [dx, dy, dz] = operation.direction_2;
          if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
            problems.push("Direction 2 must not be zero-length.");
          }
        }
        if (operation.count_2 !== undefined && (!Number.isInteger(operation.count_2) || operation.count_2 < 1)) {
          problems.push("Count 2 must be an integer of at least 1.");
        }
        if (operation.spacing_2_mm !== undefined && (!isFiniteNumber(operation.spacing_2_mm) || operation.spacing_2_mm <= 0)) {
          problems.push("Spacing 2 must be a positive number.");
        }
      }
      break;
    }
    case "circ_pattern_active": {
      if (!isPoint3(operation.axis_origin)) {
        problems.push("The axis origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.axis_direction)) {
        problems.push("The axis direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.axis_direction;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The axis direction must not be zero-length.");
        }
      }
      if (!Number.isInteger(operation.count) || operation.count < 1) {
        problems.push("The pattern count must be an integer of at least 1.");
      }
      if (!isFiniteNumber(operation.angle_rad) || operation.angle_rad <= 0) {
        problems.push("The pattern angle must be a positive number (in radians).");
      }
      break;
    }
    case "mirror_active": {
      if (!isPoint3(operation.plane_origin)) {
        problems.push("The mirror plane origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.plane_normal)) {
        problems.push("The mirror plane normal needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.plane_normal;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The mirror plane normal must not be zero-length.");
        }
      }
      problems.push(...validatePlaneAttachment(operation.plane_feature));
      break;
    }
    case "create_work_plane": {
      if (!isPoint3(operation.origin)) {
        problems.push("The work plane origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.normal)) {
        problems.push("The work plane normal needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.normal;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The work plane normal must not be zero-length.");
        }
      }
      problems.push(...validateOffsetDerivation(operation));
      break;
    }
    case "create_work_axis": {
      if (!isPoint3(operation.origin)) {
        problems.push("The work axis origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.direction)) {
        problems.push("The work axis direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.direction;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The work axis direction must not be zero-length.");
        }
      }
      break;
    }
    // Tier 2 modelling operations validation
    case "create_sphere": {
      if (!isFiniteNumber(operation.r_mm) || operation.r_mm < 0.01) {
        problems.push("The sphere radius must be at least 0.01 mm.");
      }
      break;
    }
    case "create_cone": {
      if (!isFiniteNumber(operation.r1_mm) || operation.r1_mm < 0) {
        problems.push("The cone bottom radius must be a non-negative number.");
      }
      if (!isFiniteNumber(operation.r2_mm) || operation.r2_mm < 0) {
        problems.push("The cone top radius must be a non-negative number.");
      }
      if (operation.r1_mm === 0 && operation.r2_mm === 0) {
        problems.push("At least one cone radius must be positive.");
      }
      if (!isFiniteNumber(operation.h_mm) || operation.h_mm < 0.01) {
        problems.push("The cone height must be at least 0.01 mm.");
      }
      break;
    }
    case "create_torus": {
      if (!isFiniteNumber(operation.r_major_mm) || operation.r_major_mm < 0.01) {
        problems.push("The torus major radius must be at least 0.01 mm.");
      }
      if (!isFiniteNumber(operation.r_minor_mm) || operation.r_minor_mm < 0.01) {
        problems.push("The torus minor radius must be at least 0.01 mm.");
      }
      if (isFiniteNumber(operation.r_major_mm) && isFiniteNumber(operation.r_minor_mm) && operation.r_major_mm <= operation.r_minor_mm) {
        problems.push("The torus major radius must exceed the minor radius.");
      }
      break;
    }
    case "scale_active": {
      if (!isFiniteNumber(operation.factor) || operation.factor <= 0) {
        problems.push("The scale factor must be a finite positive number.");
      }
      break;
    }
    case "rotate_active": {
      if (!isPoint3(operation.axis_origin)) {
        problems.push("The rotation axis origin needs three finite coordinates.");
      }
      if (!isPoint3(operation.axis_direction)) {
        problems.push("The rotation axis direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.axis_direction;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The rotation axis direction must not be zero-length.");
        }
      }
      if (!isFiniteNumber(operation.angle_rad)) {
        problems.push("The rotation angle must be a finite number (in radians).");
      }
      break;
    }
    case "offset_active": {
      if (!isFiniteNumber(operation.offset_mm)) {
        problems.push("The offset distance must be a finite number.");
      }
      break;
    }
    case "sew_active": {
      if (!isFiniteNumber(operation.tolerance_mm) || operation.tolerance_mm <= 0) {
        problems.push("The sew tolerance must be a positive number.");
      }
      break;
    }
    case "clean_active": {
      // No parameters to validate.
      break;
    }
    case "draft_angle": {
      if (operation.face_ids.length === 0) {
        problems.push("Select at least one face to apply the draft angle to.");
      }
      if (!isFiniteNumber(operation.angle_rad) || operation.angle_rad <= 0) {
        problems.push("The draft angle must be a positive number (in radians).");
      }
      if (!isPoint3(operation.pull_direction)) {
        problems.push("The pull direction needs three finite numbers.");
      } else {
        const [dx, dy, dz] = operation.pull_direction;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.01) {
          problems.push("The pull direction must not be zero-length.");
        }
      }
      break;
    }
    case "create_box": {
      for (const [label, v] of [
        ["dx", operation.dx_mm],
        ["dy", operation.dy_mm],
        ["dz", operation.dz_mm],
      ] as const) {
        if (!isFiniteNumber(v) || v <= 0) {
          problems.push(`The box ${label} must be a positive number.`);
        }
      }
      break;
    }
    case "create_cylinder": {
      if (!isFiniteNumber(operation.r_mm) || operation.r_mm <= 0) {
        problems.push("The cylinder radius must be a positive number.");
      }
      if (!isFiniteNumber(operation.h_mm) || operation.h_mm <= 0) {
        problems.push("The cylinder height must be a positive number.");
      }
      break;
    }
    case "split_body": {
      if (typeof operation.target_feature !== "string" || operation.target_feature.trim() === "") {
        problems.push("A split must name the target body feature.");
      }
      if (!isPoint3(operation.plane_origin)) {
        problems.push("The split plane origin needs three finite numbers.");
      }
      if (!isPoint3(operation.plane_normal)) {
        problems.push("The split plane normal needs three finite numbers.");
      } else {
        const [nx, ny, nz] = operation.plane_normal;
        if (Math.sqrt(nx * nx + ny * ny + nz * nz) < 1e-6) {
          problems.push("The split plane normal must not be zero-length.");
        }
      }
      break;
    }
    case "path_pattern_active": {
      if (
        typeof operation.target_feature !== "string" ||
        operation.target_feature.trim() === ""
      ) {
        problems.push("A path pattern must name the target body feature.");
      }
      if (!Array.isArray(operation.path_points_mm) || operation.path_points_mm.length < 2) {
        problems.push("A path pattern needs at least 2 path points.");
      } else if (!operation.path_points_mm.every(isPoint3)) {
        problems.push("Every path point needs three finite coordinates.");
      }
      break;
    }
    case "offset_face": {
      if (!isPoint3(operation.plane_point_mm)) {
        problems.push("The offset plane point needs three finite numbers.");
      }
      if (!isPoint3(operation.plane_normal_mm)) {
        problems.push("The offset plane normal needs three finite numbers.");
      } else {
        const [nx, ny, nz] = operation.plane_normal_mm;
        if (Math.sqrt(nx * nx + ny * ny + nz * nz) < 1e-6) {
          problems.push("The offset plane normal must not be zero-length.");
        }
      }
      if (
        !isFiniteNumber(operation.tol_mm) ||
        operation.tol_mm <= 0 ||
        operation.tol_mm > 100
      ) {
        problems.push("The plane tolerance must be positive and at most 100 mm.");
      }
      if (
        !isFiniteNumber(operation.distance_mm) ||
        Math.abs(operation.distance_mm) <= 1e-9
      ) {
        problems.push("The offset distance must be a non-zero finite number.");
      } else if (Math.abs(operation.distance_mm) > 1_000_000) {
        problems.push("The offset distance must not exceed 1,000,000 mm.");
      }
      break;
    }
    case "bspline_solid": {
      const { u, v } = operation;
      if (!Number.isInteger(u) || !Number.isInteger(v) || u < 2 || v < 3) {
        problems.push("A B-spline tube needs an integer grid of at least 2 x 3.");
      } else if (u > 64 || v > 256) {
        problems.push("The B-spline grid must be at most 64 x 256.");
      } else {
        if (operation.u_periodic && u < 3) {
          problems.push("A periodic B-spline tube needs at least 3 rows.");
        }
        if (!Array.isArray(operation.points_mm) || operation.points_mm.length !== u * v) {
          problems.push(`The grid needs exactly ${u * v} points for ${u} x ${v}.`);
        } else if (!operation.points_mm.every(isPoint3)) {
          problems.push("Every grid point needs three finite coordinates.");
        } else {
          const same = (a: Point3, b: Point3) =>
            Math.abs(a[0] - b[0]) <= 1e-9 &&
            Math.abs(a[1] - b[1]) <= 1e-9 &&
            Math.abs(a[2] - b[2]) <= 1e-9;
          if (operation.points_mm.every((p) => same(p, operation.points_mm[0]))) {
            problems.push("All grid points are identical.");
          }
        }
      }
      break;
    }
  }

  return problems;
}

export function validateProfile(profile: ProfileValue): string[] {
  const problems: string[] = [];
  if (profile.profile === "polygon") {
    const points = profile.points_mm;
    if (points.length < MIN_PROFILE_POINTS) {
      problems.push(`A closed profile needs at least ${MIN_PROFILE_POINTS} points.`);
    }
    if (points.length > MAX_PROFILE_POINTS) {
      problems.push(`A profile cannot have more than ${MAX_PROFILE_POINTS} points.`);
    }
    if (!points.every(isPoint3)) {
      problems.push("Every profile point needs three finite coordinates.");
      return problems;
    }
    for (let i = 1; i < points.length; i += 1) {
      if (samePoint(points[i - 1], points[i])) {
        problems.push(`Points ${i} and ${i + 1} are the same; that is a zero-length edge.`);
        break;
      }
    }
    if (points.length >= 2 && samePoint(points[0], points[points.length - 1])) {
      problems.push("The loop closes automatically — do not repeat the first point.");
    }
  } else if (profile.profile === "circle") {
    if (!isFiniteNumber(profile.r_mm) || profile.r_mm < 0.01) {
      problems.push("The circle radius must be at least 0.01 mm.");
    }
    if (!isPoint3(profile.normal)) {
      problems.push("The circle plane normal needs three finite numbers.");
    } else {
      const [x, y, z] = profile.normal;
      if (Math.sqrt(x * x + y * y + z * z) < 1e-9) {
        problems.push("The circle plane normal cannot be a zero vector.");
      }
    }
    if (!isPoint3(profile.center_mm)) {
      problems.push("The circle center needs three finite coordinates.");
    }
  } else if (profile.profile === "ellipse") {
    if (!isFiniteNumber(profile.a_mm) || profile.a_mm < 0.01) {
      problems.push("The ellipse semi-major axis must be at least 0.01 mm.");
    }
    if (!isFiniteNumber(profile.b_mm) || profile.b_mm < 0.01) {
      problems.push("The ellipse semi-minor axis must be at least 0.01 mm.");
    }
    if (!isPoint3(profile.normal)) {
      problems.push("The ellipse plane normal needs three finite numbers.");
    } else {
      const [x, y, z] = profile.normal;
      if (Math.sqrt(x * x + y * y + z * z) < 1e-9) {
        problems.push("The ellipse plane normal cannot be a zero vector.");
      }
    }
    if (!isPoint3(profile.center_mm)) {
      problems.push("The ellipse center needs three finite coordinates.");
    }
  } else if (profile.profile === "spline") {
    if (profile.control_points_mm.length < 2) {
      problems.push("A spline needs at least 2 control points.");
    }
    if (!profile.control_points_mm.every(isPoint3)) {
      problems.push("Every spline control point needs three finite coordinates.");
    }
  }
  return problems;
}

export function validateEdgeSet(edges: EdgeSetValue): string[] {
  if (edges.edges === "all") return [];
  const problems: string[] = [];
  if (!isFiniteNumber(edges.z_mm)) problems.push("The selection plane must be a finite number.");
  if (!isFiniteNumber(edges.tol_mm) || edges.tol_mm <= 0) {
    problems.push("The selection tolerance must be greater than zero.");
  }
  return problems;
}

function samePoint(a: Point3, b: Point3): boolean {
  return (
    Math.abs(a[0] - b[0]) < 1e-9 &&
    Math.abs(a[1] - b[1]) < 1e-9 &&
    Math.abs(a[2] - b[2]) < 1e-9
  );
}

/** A rectangular profile in the XY plane — the most common authored sketch. */
export function rectangleProfile(widthMm: number, heightMm: number): ProfileValue {
  return {
    profile: "polygon",
    points_mm: [
      [0, 0, 0],
      [widthMm, 0, 0],
      [widthMm, heightMm, 0],
      [0, heightMm, 0],
    ],
  };
}

/** A circular profile in the plane whose normal is +Z, centred on the given point. */
export function circleProfile(radiusMm: number, centerMm: Point3 = [0, 0, 0]): ProfileValue {
  return { profile: "circle", r_mm: radiusMm, normal: [0, 0, 1], center_mm: centerMm };
}

/** An elliptical profile in the plane whose normal is +Z (Gate 8). */
export function ellipseProfile(
  aMm: number,
  bMm: number,
  centerMm: Point3 = [0, 0, 0],
): ProfileValue {
  return { profile: "ellipse", a_mm: aMm, b_mm: bMm, normal: [0, 0, 1], center_mm: centerMm };
}

/** A B-spline profile through the given control points (Gate 8). */
export function splineProfile(
  controlPointsMm: Point3[],
  degree: number = 3,
): ProfileValue {
  return { profile: "spline", control_points_mm: controlPointsMm, degree };
}

/**
 * The outcome of turning a sketch into an extrusion profile.
 *
 * Deliberately a result, not an exception: the modelling panel validates on
 * every render, so a malformed sketch must surface as an honest problem string
 * that disables the Plan button — never as a thrown error that crashes render.
 */
export type SketchProfileResult =
  | { ok: true; profile: ProfileValue }
  | { ok: false; problems: string[] };

type SketchDocLike = import("../components/engineering/SketchCanvas").SketchDocument;

/**
 * Convert a SketchDocument into a ProfileValue the kernel can extrude.
 *
 * Contract (mirroring the kernel's own profile rules):
 * - The sketch lies in the XY plane at Z=0; its metadata units are mm.
 * - A line-only sketch must form ONE simple closed loop: every point it touches
 *   has exactly two incident line segments — no open ends, no branches, no
 *   second loop. The returned polygon does NOT repeat the first point: the
 *   kernel closes the loop itself and `validateProfile` refuses an explicit
 *   closure, so repeating it here would make every sketch extrusion fail.
 * - A sketch that is exactly one circle becomes a circle profile.
 * - Anything else (arcs, splines, line+circle mixes) is refused BY NAME rather
 *   than silently dropped — an honest limitation, not a hidden truncation.
 */
export function sketchToProfile(doc: SketchDocLike | null | undefined): SketchProfileResult {
  const fail = (...problems: string[]): SketchProfileResult => ({ ok: false, problems });

  if (!doc) {
    return fail("No sketch is loaded — draw one at /app/engineering/sketch first.");
  }
  if (!Array.isArray(doc.segments) || doc.segments.length === 0) {
    return fail("The sketch is empty — draw a closed outline before extruding it.");
  }

  const pointById = new Map(doc.points.map((p) => [p.id, p]));
  const lines = doc.segments.filter((s) => s.type === "line");
  const nonLines = doc.segments.filter((s) => s.type !== "line");

  if (nonLines.length > 0) {
    // A lone circle, ellipse or spline is a first-class kernel profile;
    // every other combination is named.
    if (doc.segments.length === 1 && nonLines[0].type === "circle") {
      const circle = nonLines[0];
      const center = pointById.get(circle.center);
      if (!center) return fail("The circle's centre point is missing from the sketch.");
      if (!Number.isFinite(center.x) || !Number.isFinite(center.y)) {
        return fail("The circle centre needs finite coordinates before it can reach the kernel.");
      }
      return {
        ok: true,
        profile: {
          profile: "circle",
          r_mm: circle.radius,
          normal: [0, 0, 1],
          center_mm: [center.x, center.y, 0],
        },
      };
    }
    // SKETCH-007: a lone ellipse extrudes through the kernel's real
    // high-resolution ellipse profile (Gate 8).
    if (doc.segments.length === 1 && nonLines[0].type === "ellipse") {
      const ellipse = nonLines[0];
      const center = pointById.get(ellipse.center);
      if (!center) return fail("The ellipse's centre point is missing from the sketch.");
      if (!Number.isFinite(center.x) || !Number.isFinite(center.y)) {
        return fail("The ellipse centre needs finite coordinates before it can reach the kernel.");
      }
      if (!(ellipse.aMm > 0.01) || !(ellipse.bMm > 0.01)) {
        return fail("Both ellipse semi-axes must be at least 0.01 mm.");
      }
      return {
        ok: true,
        profile: {
          profile: "ellipse",
          a_mm: ellipse.aMm,
          b_mm: ellipse.bMm,
          normal: [0, 0, 1],
          center_mm: [center.x, center.y, 0],
        },
      };
    }
    // SKETCH-009: a lone spline extrudes through the kernel's control-point
    // spline profile (degree 3, clamped-default knots and unit weights on
    // the kernel side). The spline must have 2+ finite control points.
    if (doc.segments.length === 1 && nonLines[0].type === "spline") {
      const spline = nonLines[0];
      const points = spline.controlPoints
        .map((id) => pointById.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
      if (points.length < 2) {
        return fail("A spline profile needs at least 2 control points present in the sketch.");
      }
      if (!points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) {
        return fail("Every spline control point needs finite coordinates before it can reach the kernel.");
      }
      return {
        ok: true,
        profile: {
          profile: "spline",
          control_points_mm: points.map((p) => [p.x, p.y, 0] as Point3),
          degree: Math.min(3, points.length - 1),
        },
      };
    }
    const kinds = Array.from(new Set(nonLines.map((s) => s.type))).join(", ");
    if (lines.length === 0) {
      return fail(`This sketch holds only ${kinds} geometry — extrusion accepts a line-only closed loop or a single circle, ellipse or spline.`);
    }
    return fail(`This sketch mixes lines with ${kinds} geometry — only a line-only closed loop or a single circle, ellipse or spline can be extruded yet.`);
  }

  if (lines.length < MIN_PROFILE_POINTS) {
    return fail(`A closed profile needs at least ${MIN_PROFILE_POINTS} line segments.`);
  }

  // Validate endpoints and build the point → incident-segments adjacency map.
  const adjacency = new Map<string, string[]>();
  const segById = new Map(lines.map((s) => [s.id, s]));
  for (const seg of lines) {
    if (seg.p1 === seg.p2) {
      return fail(`Line segment ${seg.id} starts and ends at the same point.`);
    }
    for (const endpoint of [seg.p1, seg.p2]) {
      const point = pointById.get(endpoint);
      if (!point) return fail(`Line segment ${seg.id} references a point that is not in the sketch.`);
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
        return fail(`Point ${endpoint} needs finite coordinates before it can reach the kernel.`);
      }
      const incident = adjacency.get(endpoint);
      if (incident) incident.push(seg.id);
      else adjacency.set(endpoint, [seg.id]);
    }
  }

  // A simple closed loop touches every point it uses exactly twice.
  for (const [pointId, incident] of adjacency) {
    if (incident.length === 1) {
      return fail(`The outline is open at point ${pointId} — the line segments must form one closed loop.`);
    }
    if (incident.length > 2) {
      return fail(`Line segments branch at point ${pointId} — extrusion needs a single closed loop.`);
    }
  }

  // Walk the loop; the degree check above guarantees a step is always available
  // until the walk returns to the start.
  const start = lines[0].p1;
  const loopIds: string[] = [start];
  const usedSegments = new Set<string>();
  let current = start;
  while (usedSegments.size < lines.length) {
    const nextSegmentId = adjacency.get(current)!.find((id) => !usedSegments.has(id));
    if (nextSegmentId === undefined) break;
    usedSegments.add(nextSegmentId);
    const seg = segById.get(nextSegmentId)!;
    current = seg.p1 === current ? seg.p2 : seg.p1;
    if (current === start) break;
    loopIds.push(current);
  }

  if (usedSegments.size !== lines.length) {
    return fail("The sketch holds more than one separate loop — extrude one closed loop at a time.");
  }
  if (loopIds.length < MIN_PROFILE_POINTS) {
    return fail(`A closed profile needs at least ${MIN_PROFILE_POINTS} distinct points.`);
  }

  return {
    ok: true,
    profile: {
      profile: "polygon",
      // The first point is deliberately NOT repeated: the kernel closes the loop.
      points_mm: loopIds.map((id) => {
        const p = pointById.get(id)!;
        return [p.x, p.y, 0] as Point3;
      }),
    },
  };
}

/** "The edges lying on this Z plane" — how a top or bottom face is selected. */
export function edgesAtZ(zMm: number, tolMm = 1e-6): EdgeSetValue {
  return { edges: "at_z", z_mm: zMm, tol_mm: tolMm };
}

/**
 * Map human-readable operation names (from the kernel's `model_available_operations`
 * IPC) to the `ModellingOperation["op"]` discriminator. Names the kernel doesn't
 * recognise are silently dropped — the list is a filter, not a validator.
 */
/** Exported (D-07): the kernel's 26 `operation_name` strings → panel op ids. */
export const NAME_TO_OP: Record<string, ModellingOperation["op"]> = {
  Box: "create_box",
  Cylinder: "create_cylinder",
  Extrude: "extrude_profile",
  Translate: "translate_active" as ModellingOperation["op"],
  Boolean: "boolean_active",
  "Cut Extrude": "cut_extrude",
  Fillet: "fillet_active",
  Chamfer: "chamfer_active",
  Loft: "loft_active",
  Sweep: "sweep_active",
  Revolve: "revolve_active",
  "Revolve Cut": "revolve_cut",
  // Tier 1 modelling operations
  Wedge: "create_wedge",
  Airfoil: "create_naca_airfoil",
  "Airfoil 5-digit": "create_naca5_digit_airfoil",
  Wing: "create_wing",
  "Sweep Cut": "sweep_cut",
  "Loft Cut": "loft_cut",
  Rib: "rib_active",
  Thread: "helical_thread",
  "Helical Thread": "helical_thread",
  Web: "web_active",
  Hole: "hole_active",
  Shell: "shell_active",
  "Rect Pattern": "rect_pattern_active",
  "Circ Pattern": "circ_pattern_active",
  Mirror: "mirror_active",
  "Work Plane": "create_work_plane",
  "Work Axis": "create_work_axis",
  // Tier 2
  Sphere: "create_sphere",
  Cone: "create_cone",
  Torus: "create_torus",
  Scale: "scale_active",
  Rotate: "rotate_active",
  Offset: "offset_active",
  Sew: "sew_active",
  Clean: "clean_active",
  Draft: "draft_angle",
  "Split Body": "split_body",
  "Path Pattern": "path_pattern_active",
  "Offset Face": "offset_face",
  "Spline Tube": "bspline_solid",
};

/**
 * Filter a list of operation names (from `model_available_operations`) to only
 * those that map to valid `ModellingOperation` ops. Returns the set of available
 * op strings for use in UI filtering.
 */
export function availableOpSet(names: string[]): Set<ModellingOperation["op"]> {
  const ops = new Set<ModellingOperation["op"]>();
  for (const name of names) {
    const op = NAME_TO_OP[name];
    if (op) ops.add(op);
  }
  return ops;
}

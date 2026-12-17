/**
 * Provenance hashing — a byte-exact port of the kernel's approval binding.
 *
 * `zylforge_kernel::plan::PlannedOperation::canonical_bytes` produces a versioned,
 * length-prefixed, big-endian byte encoding of an operation, and
 * `geometry_params_hash` is its SHA-256. Re-implementing that encoding here lets the
 * MCP attach a `provenance_hash` to every modelling proposal that is IDENTICAL to
 * the hash the kernel will compute when the operation is planned and approved
 * in-app. A human (or an audit tool) can therefore confirm that the thing approved
 * is exactly the thing proposed — the MCP invents nothing.
 *
 * If this ever drifts from the Rust encoding the hashes stop matching, which is a
 * loud, testable failure rather than a silent one. See UNIVERSAL_MCP.md.
 */

import { createHash } from "node:crypto";

import { GEOMETRY_CANONICAL_TAG } from "./constants.js";
import type { EdgeSetValue, PlannedOperation, ProfileValue, Vec3 } from "./types.js";

// The kernel prefix is the tag followed by a NUL byte: b"zylforge.geometry.v1\0".
const PREFIX = Buffer.from(`${GEOMETRY_CANONICAL_TAG}\0`, "utf8");

function u8(n: number): Buffer {
  return Buffer.from([n & 0xff]);
}

function u32be(n: number): Buffer {
  const b = Buffer.allocUnsafe(4);
  b.writeUInt32BE(n >>> 0, 0);
  return b;
}

function u64be(n: number): Buffer {
  const b = Buffer.allocUnsafe(8);
  b.writeBigUInt64BE(BigInt(Math.trunc(n)), 0);
  return b;
}

/** IEEE-754 f64, big-endian — identical to Rust `f64::to_bits().to_be_bytes()`. */
function f64be(v: number): Buffer {
  const b = Buffer.allocUnsafe(8);
  b.writeDoubleBE(v, 0);
  return b;
}

function lenPrefixed(bytes: Buffer): Buffer {
  return Buffer.concat([u32be(bytes.length), bytes]);
}

function vec3(parts: Buffer[], v: Vec3): void {
  parts.push(f64be(v[0]), f64be(v[1]), f64be(v[2]));
}

/**
 * Canonical face reference (`append_face_ref`). Component id and stable
 * geometric key are both part of a face's identity, and the normal decides
 * whether an orientation mate is enforceable at all - so an approval that
 * omits it approves a different solve. Presence tags mirror the kernel's
 * `Option` encoding exactly.
 */
function appendFaceRef(
  parts: Buffer[],
  face: { component: string; face_id: number; face_key?: string | null; normal?: Vec3 | null },
): void {
  parts.push(lenPrefixed(Buffer.from(face.component, "utf8")));
  parts.push(u64be(face.face_id));
  if (face.face_key == null) {
    parts.push(u8(0));
  } else {
    parts.push(u8(1), lenPrefixed(Buffer.from(face.face_key, "utf8")));
  }
  if (face.normal == null) {
    parts.push(u8(0));
  } else {
    parts.push(u8(1));
    vec3(parts, face.normal);
  }
}

/** Canonical bytes for a profile (`append_profile`). */
function appendProfile(parts: Buffer[], profile: ProfileValue): void {
  if (profile.profile === "polygon") {
    parts.push(u8(1), u32be(profile.points_mm.length));
    for (const p of profile.points_mm) {
      vec3(parts, p);
    }
  } else if (profile.profile === "circle") {
    // Circle: tag 2, then r, normal (3), center (3).
    parts.push(u8(2), f64be(profile.r_mm));
    vec3(parts, profile.normal);
    vec3(parts, profile.center_mm);
  } else if (profile.profile === "ellipse") {
    // Ellipse: tag 3, then a, b, normal (3), center (3).
    parts.push(u8(3), f64be(profile.a_mm), f64be(profile.b_mm));
    vec3(parts, profile.normal);
    vec3(parts, profile.center_mm);
  } else {
    // Spline: tag 4, length-prefixed control points, degree (u32),
    // length-prefixed knots, length-prefixed weights.
    parts.push(u8(4), u32be(profile.control_points_mm.length));
    for (const p of profile.control_points_mm) {
      vec3(parts, p);
    }
    parts.push(u32be(profile.degree), u32be(profile.knots.length));
    for (const k of profile.knots) {
      parts.push(f64be(k));
    }
    parts.push(u32be(profile.weights.length));
    for (const w of profile.weights) {
      parts.push(f64be(w));
    }
  }
}

/** Canonical bytes for an edge selection (`append_edge_set`). */
function appendEdgeSet(parts: Buffer[], edges: EdgeSetValue): void {
  if (edges.edges === "all") {
    parts.push(u8(1));
  } else {
    parts.push(u8(2), f64be(edges.z_mm), f64be(edges.tol_mm));
  }
}

function booleanDiscriminant(kind: "union" | "subtract" | "intersect"): number {
  switch (kind) {
    case "union":
      return 1;
    case "subtract":
      return 2;
    case "intersect":
      return 3;
  }
}

/** Optional f64 with presence tag — mirrors the kernel `append_optional_f64`. */
function optionalF64(parts: Buffer[], v: number | undefined | null): void {
  if (v === undefined || v === null) {
    parts.push(u8(0));
  } else {
    parts.push(u8(1), f64be(v));
  }
}

/** Optional string with presence tag — mirrors the kernel `append_optional_str`. */
function optionalStr(parts: Buffer[], s: string | undefined | null): void {
  if (s === undefined || s === null) {
    parts.push(u8(0));
  } else {
    parts.push(u8(1), lenPrefixed(Buffer.from(s, "utf8")));
  }
}

/**
 * The canonical, versioned bytes for a planned operation. Mirrors the Rust match
 * arm-for-arm, including the numeric discriminants (1..=17) and field order.
 */
export function canonicalBytes(op: PlannedOperation): Buffer {
  const parts: Buffer[] = [PREFIX];
  switch (op.op) {
    case "create_box":
      parts.push(u8(1), f64be(op.dx_mm), f64be(op.dy_mm), f64be(op.dz_mm));
      break;
    case "create_cylinder":
      parts.push(u8(2), f64be(op.r_mm), f64be(op.h_mm));
      break;
    case "translate_active":
      parts.push(u8(3), f64be(op.dx_mm), f64be(op.dy_mm), f64be(op.dz_mm));
      break;
    case "extrude_profile":
      parts.push(u8(4));
      appendProfile(parts, op.profile);
      vec3(parts, op.vector_mm);
      optionalStr(parts, op.plane_feature);
      break;
    case "boolean_active":
      parts.push(u8(5), u8(booleanDiscriminant(op.kind)), lenPrefixed(Buffer.from(op.tool_feature, "utf8")));
      break;
    case "fillet_active":
      parts.push(u8(6), f64be(op.radius_mm));
      appendEdgeSet(parts, op.edges);
      break;
    case "chamfer_active":
      parts.push(u8(7), f64be(op.distance_mm));
      appendEdgeSet(parts, op.edges);
      break;
    case "loft_active":
      parts.push(u8(8), u32be(op.sections.length));
      for (const section of op.sections) {
        appendProfile(parts, section);
      }
      parts.push(u8(op.ruled ? 1 : 0));
      break;
    case "sweep_active":
      parts.push(u8(9));
      appendProfile(parts, op.profile);
      parts.push(u32be(op.spine_points_mm.length));
      for (const p of op.spine_points_mm) {
        vec3(parts, p);
      }
      break;
    case "revolve_active":
      parts.push(u8(10));
      appendProfile(parts, op.profile);
      vec3(parts, op.axis_origin);
      vec3(parts, op.axis_direction);
      parts.push(f64be(op.angle_rad));
      break;
    case "revolve_cut":
      parts.push(u8(31), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      appendProfile(parts, op.profile);
      vec3(parts, op.axis_origin);
      vec3(parts, op.axis_direction);
      parts.push(f64be(op.angle_rad));
      break;
    case "hole_active":
      parts.push(u8(11));
      vec3(parts, op.position);
      vec3(parts, op.direction);
      parts.push(f64be(op.radius_mm), f64be(op.depth_mm), u8(op.through_all ? 1 : 0));
      break;
    case "shell_active":
      parts.push(u8(12), f64be(op.thickness_mm), u32be(op.open_face_ids.length));
      for (const id of op.open_face_ids) {
        parts.push(u64be(id));
      }
      break;
    case "rect_pattern_active":
      parts.push(u8(13));
      vec3(parts, op.direction_1);
      parts.push(u32be(op.count_1), f64be(op.spacing_1_mm));
      if (op.direction_2 !== null) {
        parts.push(u8(1));
        vec3(parts, op.direction_2);
        parts.push(u32be(op.count_2 ?? 1), f64be(op.spacing_2_mm ?? 0));
      } else {
        parts.push(u8(0));
      }
      break;
    case "circ_pattern_active":
      parts.push(u8(14));
      vec3(parts, op.axis_origin);
      vec3(parts, op.axis_direction);
      parts.push(u32be(op.count), f64be(op.angle_rad));
      break;
    case "mirror_active":
      parts.push(u8(15));
      vec3(parts, op.plane_origin);
      vec3(parts, op.plane_normal);
      optionalStr(parts, op.plane_feature);
      break;
    case "create_work_plane":
      parts.push(u8(16));
      vec3(parts, op.origin);
      vec3(parts, op.normal);
      optionalF64(parts, op.offset_mm);
      optionalStr(parts, op.support_plane);
      break;
    case "create_work_axis":
      parts.push(u8(17));
      vec3(parts, op.origin);
      vec3(parts, op.direction);
      break;
    case "create_sphere":
      parts.push(u8(18), f64be(op.r_mm));
      break;
    case "create_cone":
      parts.push(u8(19), f64be(op.r1_mm), f64be(op.r2_mm), f64be(op.h_mm));
      break;
    case "create_torus":
      parts.push(u8(20), f64be(op.r_major_mm), f64be(op.r_minor_mm));
      break;
    case "scale_active":
      parts.push(u8(21), f64be(op.factor));
      break;
    case "rotate_active":
      parts.push(u8(22));
      vec3(parts, op.axis_origin);
      vec3(parts, op.axis_direction);
      parts.push(f64be(op.angle_rad));
      break;
    case "offset_active":
      parts.push(u8(23), f64be(op.offset_mm));
      break;
    case "sew_active":
      parts.push(u8(24), f64be(op.tolerance_mm));
      break;
    case "clean_active":
      parts.push(u8(25));
      break;
    case "draft_angle":
      parts.push(u8(26), u32be(op.face_ids.length));
      for (const id of op.face_ids) {
        parts.push(u64be(id));
      }
      parts.push(f64be(op.angle_rad));
      vec3(parts, op.pull_direction);
      break;
    case "create_wedge":
      parts.push(u8(32), f64be(op.dx_mm), f64be(op.dy_mm), f64be(op.dz_mm));
      break;
    case "create_naca_airfoil":
      parts.push(u8(43));
      for (const v of [
        op.thickness_pct,
        op.camber_pct,
        op.camber_position_pct,
        op.chord_mm,
        op.span_mm,
      ]) {
        parts.push(f64be(v));
      }
      parts.push(u32be(op.points_per_surface));
      break;
    case "create_naca5_digit_airfoil":
      parts.push(u8(44));
      for (const v of [
        op.design_lift_coefficient,
        op.camber_position_pct,
        op.thickness_pct,
        op.chord_mm,
        op.span_mm,
      ]) {
        parts.push(f64be(v));
      }
      parts.push(u32be(op.points_per_surface));
      break;
    case "create_wing":
      parts.push(u8(45));
      for (const v of [
        op.root_thickness_pct,
        op.root_camber_pct,
        op.root_camber_position_pct,
        op.root_chord_mm,
        op.tip_thickness_pct,
        op.tip_camber_pct,
        op.tip_camber_position_pct,
        op.tip_chord_mm,
        op.span_mm,
      ]) {
        parts.push(f64be(v));
      }
      parts.push(u32be(op.points_per_surface));
      parts.push(u8(op.ruled ? 1 : 0));
      break;
    case "sweep_cut":
      parts.push(u8(33), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      appendProfile(parts, op.profile);
      parts.push(u32be(op.spine_points_mm.length));
      for (const p of op.spine_points_mm) {
        vec3(parts, p);
      }
      break;
    case "loft_cut":
      parts.push(u8(34), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      parts.push(u32be(op.sections.length));
      for (const section of op.sections) {
        appendProfile(parts, section);
      }
      parts.push(u8(op.ruled ? 1 : 0));
      break;
    case "rib_active":
      parts.push(u8(35), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      appendProfile(parts, op.profile);
      vec3(parts, op.vector_mm);
      break;
    case "web_active":
      parts.push(u8(36), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      parts.push(u32be(op.profiles.length));
      for (const profile of op.profiles) {
        appendProfile(parts, profile);
      }
      vec3(parts, op.vector_mm);
      break;
    case "helical_thread":
      parts.push(u8(37), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      parts.push(f64be(op.radius_mm), f64be(op.pitch_mm), f64be(op.height_mm), f64be(op.ridge_depth_mm));
      break;
    case "split_body":
      parts.push(u8(38), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      vec3(parts, op.plane_origin);
      vec3(parts, op.plane_normal);
      break;
    case "path_pattern_active":
      parts.push(u8(39), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      parts.push(u32be(op.path_points_mm.length));
      for (const p of op.path_points_mm) {
        vec3(parts, p);
      }
      break;
    // ---- Geometry ops whose arms were missing. Without an arm the switch
    // falls through and the operation hashes to the bare prefix, so every
    // uncovered op shared ONE provenance hash that matched no kernel plan.
    // Tag numbers mirror `PlannedOperation::canonical_bytes`. ----
    case "cut_extrude":
      // Tag 30: target feature, profile, cut vector, optional plane feature.
      parts.push(u8(30), lenPrefixed(Buffer.from(op.target_feature, "utf8")));
      appendProfile(parts, op.profile);
      vec3(parts, op.vector_mm);
      optionalStr(parts, op.plane_feature);
      break;
    case "sweep_spline":
      // Tag 40: profile, then a u32 point count and the spine points.
      parts.push(u8(40));
      appendProfile(parts, op.profile);
      parts.push(u32be(op.spine_points_mm.length));
      for (const p of op.spine_points_mm) {
        vec3(parts, p);
      }
      break;
    case "offset_face":
      // Tag 41: plane point + normal (6 f64), tolerance, signed distance.
      parts.push(u8(41));
      vec3(parts, op.plane_point_mm);
      vec3(parts, op.plane_normal_mm);
      parts.push(f64be(op.tol_mm), f64be(op.distance_mm));
      break;
    case "bspline_solid":
      // Tag 42: u, v (u32 each), periodic flag, u32 point count, points.
      parts.push(u8(42), u32be(op.u), u32be(op.v), u8(op.u_periodic ? 1 : 0));
      parts.push(u32be(op.points_mm.length));
      for (const p of op.points_mm) {
        vec3(parts, p);
      }
      break;
    // ---- Assembly operations (tags 51-68), field-for-field with the kernel. ----
    case "insert_component":
      // Tag 51: feature id, presence-tagged placement (values flat, no
      // counts - the matrix is always 4x4), then the fixed flag.
      parts.push(u8(51), lenPrefixed(Buffer.from(op.feature_id, "utf8")));
      if (op.placement == null) {
        parts.push(u8(0));
      } else {
        parts.push(u8(1));
        for (const row of op.placement) {
          for (const v of row) {
            parts.push(f64be(v));
          }
        }
      }
      parts.push(u8(op.fixed ? 1 : 0));
      break;
    case "mate_coincident":
      parts.push(u8(52));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      break;
    case "mate_parallel":
      parts.push(u8(53));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      break;
    case "mate_perpendicular":
      parts.push(u8(54));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      break;
    case "mate_distance":
      // Full f64 bits, not a decimal rendering: an approval whose digest
      // rounds the distance approves a range, not a value.
      parts.push(u8(55));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      parts.push(f64be(op.distance_mm));
      break;
    case "mate_angle":
      // Radians, full precision, exactly like the kernel.
      parts.push(u8(56));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      parts.push(f64be(op.angle_rad));
      break;
    case "remove_component":
      parts.push(u8(57), lenPrefixed(Buffer.from(op.component_id, "utf8")));
      break;
    case "rename_component_instance":
      parts.push(
        u8(58),
        lenPrefixed(Buffer.from(op.component_id, "utf8")),
        lenPrefixed(Buffer.from(op.new_name, "utf8")),
      );
      break;
    case "remove_mate":
      parts.push(u8(59), u64be(op.mate_index));
      break;
    case "replace_component":
      parts.push(
        u8(60),
        lenPrefixed(Buffer.from(op.component_id, "utf8")),
        lenPrefixed(Buffer.from(op.feature_id, "utf8")),
      );
      break;
    case "create_sub_assembly":
      parts.push(
        u8(61),
        lenPrefixed(Buffer.from(op.id, "utf8")),
        lenPrefixed(Buffer.from(op.name, "utf8")),
      );
      optionalStr(parts, op.parent);
      // Always one byte, even when absent (the kernel's serde default is false).
      parts.push(u8(op.rigid ? 1 : 0));
      break;
    case "assign_component_to_sub_assembly":
      parts.push(
        u8(62),
        lenPrefixed(Buffer.from(op.component_id, "utf8")),
        lenPrefixed(Buffer.from(op.group_id, "utf8")),
      );
      break;
    case "set_component_density":
      parts.push(u8(63), lenPrefixed(Buffer.from(op.component_id, "utf8")));
      optionalF64(parts, op.density_kg_m3);
      break;
    // Phase 1 mate kinds. Tags 64-68 continue past every tag in use; each
    // payload is the full-precision fields the user approved.
    case "mate_fixed":
      parts.push(u8(64), lenPrefixed(Buffer.from(op.component, "utf8")));
      break;
    case "mate_lock":
      parts.push(u8(65));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      for (const v of op.offset_mm) {
        parts.push(f64be(v));
      }
      break;
    case "mate_concentric":
      parts.push(u8(66));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      break;
    case "mate_symmetric":
      parts.push(u8(67));
      appendFaceRef(parts, op.face_a);
      appendFaceRef(parts, op.face_b);
      appendFaceRef(parts, op.plane);
      break;
    case "mate_width":
      parts.push(u8(68));
      appendFaceRef(parts, op.tab_a);
      appendFaceRef(parts, op.tab_b);
      appendFaceRef(parts, op.center);
      break;
  }
  return Buffer.concat(parts);
}

/**
 * SHA-256 (lower-hex) of the canonical bytes. Equals the kernel's
 * `PlannedOperation::geometry_params_hash()` for the same operation.
 */
export function geometryParamsHash(op: PlannedOperation): string {
  return createHash("sha256").update(canonicalBytes(op)).digest("hex");
}

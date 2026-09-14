/**
 * Shared Zod schema fragments (reused across modelling / FEA / CAM tools).
 *
 * Coordinates are validated as FINITE numbers so a NaN/Infinity can never reach the
 * kernel — the kernel rejects non-finite values, and rejecting them here gives the
 * caller a friendlier error earlier. Nothing here builds SQL or shell strings; every
 * value is a validated number, enum member, or structured object.
 */

import { z } from "zod";

/** A finite scalar in millimetres (or other unit named by the field). */
export const Finite = z.number().finite();

/** A 3D vector / point: [x, y, z]. */
export const Vec3Schema = z
  .tuple([Finite, Finite, Finite])
  .describe("[x, y, z] as three finite numbers");

/** A 2D point: [x, y]. */
export const Vec2Schema = z.tuple([Finite, Finite]).describe("[x, y] as two finite numbers");

/** A closed planar sketch profile (kernel `ProfileValue`, serde tag `profile`). */
export const ProfileSchema = z
  .discriminatedUnion("profile", [
    z.object({
      profile: z.literal("polygon"),
      points_mm: z
        .array(Vec3Schema)
        .min(3, "a polygon profile needs at least 3 points")
        .max(10000, "a polygon profile may not exceed 10000 points")
        .describe("Ordered, non-repeating points; the loop closes implicitly."),
    }),
    z.object({
      profile: z.literal("circle"),
      r_mm: z.number().finite().positive().describe("Circle radius in mm (> 0)."),
      normal: Vec3Schema.describe("Plane normal (must be non-zero)."),
      center_mm: Vec3Schema.default([0, 0, 0] as [number, number, number]).describe(
        "Circle centre in mm (defaults to origin)."
      ),
    }),
    z.object({
      profile: z.literal("ellipse"),
      a_mm: z.number().finite().positive().describe("Semi-major axis in mm (> 0)."),
      b_mm: z.number().finite().positive().describe("Semi-minor axis in mm (> 0)."),
      normal: Vec3Schema.describe("Plane normal."),
      center_mm: Vec3Schema.default([0, 0, 0] as [number, number, number]).describe(
        "Ellipse centre in mm (defaults to origin)."
      ),
    }),
    z.object({
      profile: z.literal("spline"),
      control_points_mm: z
        .array(Vec3Schema)
        .min(2, "a spline profile needs at least 2 control points")
        .max(10000, "a spline profile may not exceed 10000 control points")
        .describe("Control points for the spline curve."),
      degree: z.number().int().min(1).max(10).default(3).describe("Spline degree (default 3 = cubic)."),
      knots: z.array(z.number().finite()).default([]).describe("Knot vector (empty for auto)."),
      weights: z.array(z.number().finite()).default([]).describe("Per-control-point weights (empty for uniform)."),
    }),
  ])
  .describe("A closed planar profile: polygon, circle, ellipse, or spline.");

/** Which edges an operation applies to (kernel `EdgeSetValue`, serde tag `edges`). */
export const EdgeSetSchema = z
  .discriminatedUnion("edges", [
    z.object({ edges: z.literal("all") }),
    z.object({
      edges: z.literal("at_z"),
      z_mm: z.number().finite().describe("Plane height in mm."),
      tol_mm: z.number().finite().positive().describe("Selection tolerance in mm (> 0)."),
    }),
  ])
  .describe('Durable edge selection: "all" edges, or edges lying at a given z.');

/** Which boolean an operation performs. */
export const BooleanKindSchema = z
  .enum(["union", "subtract", "intersect"])
  .describe("union = join, subtract = cut, intersect = common volume");

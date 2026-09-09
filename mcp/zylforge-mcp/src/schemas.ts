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
  ])
  .describe("A closed planar profile: a polygon or a circle.");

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

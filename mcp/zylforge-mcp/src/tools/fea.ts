/**
 * FEA tools — linear-elastic structural analysis.
 *
 * All three tools are READ-ONLY: FEA meshing and solving are pure computations over
 * supplied inputs (no geometry is mutated), so results are returned directly. They
 * mirror the `fea_supported_check`, `fea_mesh_generate`, and `fea_run_analysis`
 * Tauri commands.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { Vec3Schema } from "../schemas.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import type { BoundaryCondition, FeaMesh } from "../types.js";
import { registerReadTool } from "./toolkit.js";

const FeaNodeSchema = z.object({
  id: z.number().int().nonnegative(),
  x: z.number().finite(),
  y: z.number().finite(),
  z: z.number().finite(),
});

const FeaTetraSchema = z.object({
  id: z.number().int().nonnegative(),
  n0: z.number().int().nonnegative(),
  n1: z.number().int().nonnegative(),
  n2: z.number().int().nonnegative(),
  n3: z.number().int().nonnegative(),
});

const FeaMeshSchema = z.object({
  nodes: z.array(FeaNodeSchema).min(4, "a tetrahedral mesh needs at least 4 nodes"),
  elements: z.array(FeaTetraSchema).min(1, "a mesh needs at least 1 element"),
});

const BoundaryConditionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("fixed"), node_ids: z.array(z.number().int().nonnegative()).min(1) }),
  z.object({
    type: z.literal("force"),
    node_ids: z.array(z.number().int().nonnegative()).min(1),
    fx: z.number().finite(),
    fy: z.number().finite(),
    fz: z.number().finite(),
  }),
  z.object({
    type: z.literal("pressure"),
    face_nodes: z.array(z.tuple([z.number().int(), z.number().int(), z.number().int()])).min(1),
    pressure_pa: z.number().finite(),
  }),
]);

export function registerFeaTools(server: McpServer, bridge: KernelBridge): void {
  registerReadTool(
    server,
    "zylforge_fea_supported_check",
    {
      title: "FEA support check",
      description:
        "Check whether ZylForge FEA supports a geometry type (box | cylinder | prism) and list the standard material ids. Read-only.",
      inputSchema: { geometry_type: z.string().min(1).describe('Geometry type, e.g. "box".') },
    },
    async (a) => {
      const info = await bridge.feaSupportedCheck(a.geometry_type);
      return { data: info, structured: info as unknown as Record<string, unknown> };
    }
  );

  registerReadTool(
    server,
    "zylforge_fea_mesh_generate",
    {
      title: "FEA mesh generation",
      description:
        "Generate a tetrahedral mesh for a supported primitive. dimensions_mm = [dx, dy, dz]; optional divisions = [nx, ny, nz]. Returns nodes + tetra elements (coordinates in metres). Read-only.",
      inputSchema: {
        geometry_type: z.string().min(1).describe('Geometry type, e.g. "box".'),
        dimensions_mm: Vec3Schema.describe("[dx, dy, dz] in mm."),
        divisions: z
          .tuple([z.number().int().min(1), z.number().int().min(1), z.number().int().min(1)])
          .optional()
          .describe("Optional [nx, ny, nz] element divisions."),
      },
    },
    async (a) => {
      const mesh: FeaMesh = await bridge.feaMeshGenerate({
        geometry_type: a.geometry_type,
        dimensions_mm: a.dimensions_mm,
        divisions: a.divisions,
      });
      return {
        data: mesh,
        structured: { node_count: mesh.nodes.length, element_count: mesh.elements.length },
      };
    }
  );

  registerReadTool(
    server,
    "zylforge_fea_run_analysis",
    {
      title: "FEA run analysis",
      description:
        "Run a linear-elastic analysis over a mesh with a standard material id and boundary conditions " +
        "(fixed | force | pressure). Returns per-node displacements, per-element von Mises stress, and the " +
        "minimum safety factor. Read-only.",
      inputSchema: {
        material_id: z.string().min(1).describe('Material id, e.g. "6061-t6" (see zylforge_materials_list).'),
        mesh: FeaMeshSchema,
        boundary_conditions: z.array(BoundaryConditionSchema).min(1, "at least one boundary condition is required"),
      },
    },
    async (a) => {
      const results = await bridge.feaRunAnalysis({
        material_id: a.material_id,
        mesh: a.mesh,
        boundary_conditions: a.boundary_conditions as BoundaryCondition[],
      });
      return {
        data: results,
        structured: {
          max_von_mises_pa: results.max_von_mises_pa,
          min_safety_factor: results.min_safety_factor,
          converged: results.converged,
        },
      };
    }
  );
}

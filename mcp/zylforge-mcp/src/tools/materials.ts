/**
 * Materials tools — the standard engineering material library.
 *
 * Both tools are READ-ONLY. Each record carries the properties FEA needs: Young's
 * modulus E (Pa), Poisson's ratio ν, density ρ (kg/m³), and yield strength (Pa).
 * The ids match the FEA solver's `standard_material` library.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { KernelBridge } from "../transport/kernelBridge.js";
import { registerReadTool } from "./toolkit.js";

export function registerMaterialsTools(server: McpServer, bridge: KernelBridge): void {
  registerReadTool(
    server,
    "zylforge_materials_list",
    {
      title: "List materials",
      description:
        "List the standard material library: id, name, elastic_modulus_pa (E), poisson_ratio (nu), " +
        "density_kg_m3, and yield_strength_pa. Read-only. Use an id with FEA analysis.",
      inputSchema: {},
    },
    async () => {
      const materials = await bridge.materialsList();
      return { data: materials, structured: { count: materials.length, ids: materials.map((m) => m.id) } };
    }
  );

  registerReadTool(
    server,
    "zylforge_materials_get",
    {
      title: "Get material",
      description:
        "Get one material by id (e.g. a36, 6061-t6, 7075-t6, 304-stainless, ti-6al-4v). Read-only. " +
        "Returns { found: false } when the id is unknown.",
      inputSchema: { material_id: z.string().min(1).describe("Material id, e.g. 6061-t6.") },
    },
    async (a) => {
      const material = await bridge.materialsGet(a.material_id);
      if (material === null) {
        return {
          data: { found: false, material_id: a.material_id },
          structured: { found: false, material_id: a.material_id },
        };
      }
      return { data: material, structured: material as unknown as Record<string, unknown> };
    }
  );
}

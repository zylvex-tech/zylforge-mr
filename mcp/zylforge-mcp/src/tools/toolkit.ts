/**
 * Tool-registration helpers shared across the read-only tool groups.
 *
 * `registerReadTool` wires a Zod-validated, read-only tool that returns JSON. The
 * generic threads the input shape `S` so each handler receives fully-typed,
 * re-validated arguments with no `any`.
 */

import type { McpServer, ToolCallback } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { errorResult, jsonResult } from "../result.js";

/** What a read tool's `run` returns: pretty-printed `data` + optional structured object. */
export interface ToolData {
  data: unknown;
  structured?: Record<string, unknown>;
}

/** Register a read-only tool (safe to return kernel results directly). */
export function registerReadTool<S extends z.ZodRawShape>(
  server: McpServer,
  name: string,
  config: { title: string; description: string; inputSchema: S },
  run: (args: z.infer<z.ZodObject<S>>) => Promise<ToolData>
): void {
  const handler = async (args: unknown): Promise<CallToolResult> => {
    try {
      const parsed = z.object(config.inputSchema).parse(args);
      const out = await run(parsed);
      return jsonResult(out.data, out.structured);
    } catch (error) {
      return errorResult(error);
    }
  };
  server.registerTool(
    name,
    {
      title: config.title,
      description: config.description,
      inputSchema: config.inputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    handler as ToolCallback<S>
  );
}

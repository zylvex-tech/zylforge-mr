/**
 * Helpers for building MCP tool responses (`CallToolResult`).
 *
 * Read-only tools return JSON via `jsonResult`. Mutating tools return an
 * `approval_required` envelope via `approvalResult` — a valid, non-error result
 * that tells the caller a human must approve the proposal in the ZylForge app.
 * Failures return `errorResult` with `isError: true` and an actionable message.
 */

import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

import { CHARACTER_LIMIT } from "./constants.js";
import type { ApprovalRequired } from "./types.js";

function text(value: string): CallToolResult["content"][number] {
  return { type: "text", text: value };
}

/** Truncate an over-long string with a clear, actionable note. */
function clamp(value: string): string {
  if (value.length <= CHARACTER_LIMIT) {
    return value;
  }
  const head = value.slice(0, CHARACTER_LIMIT);
  return `${head}\n\n[truncated: response exceeded ${CHARACTER_LIMIT} characters — narrow the request or paginate]`;
}

/** A structured JSON result. `data` is pretty-printed; `structured` is machine-readable. */
export function jsonResult(data: unknown, structured?: Record<string, unknown>): CallToolResult {
  const body = clamp(JSON.stringify(data, null, 2));
  const result: CallToolResult = { content: [text(body)] };
  if (structured !== undefined) {
    result.structuredContent = structured;
  }
  return result;
}

/** An approval-required envelope. Not an error — the proposal is valid and awaits a human. */
export function approvalResult(envelope: ApprovalRequired): CallToolResult {
  const banner =
    "APPROVAL REQUIRED — this is a PROPOSAL, nothing has been executed.\n" +
    "AI/MCP clients may only plan ZylForge geometry and release operations; a human must " +
    "approve this in the ZylForge desktop app, where the kernel re-validates it and the " +
    "native authority signs it. See `next_step`.\n\n";
  const body = clamp(banner + JSON.stringify(envelope, null, 2));
  return {
    content: [text(body)],
    structuredContent: envelope as unknown as Record<string, unknown>,
  };
}

/** An error result with an actionable message. */
export function errorResult(error: unknown): CallToolResult {
  const message =
    error instanceof Error ? error.message : typeof error === "string" ? error : JSON.stringify(error);
  return {
    content: [text(`Error: ${message}`)],
    isError: true,
  };
}

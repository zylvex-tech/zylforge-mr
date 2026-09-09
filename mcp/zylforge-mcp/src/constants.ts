/**
 * Shared constants for the ZylForge Universal MCP server.
 */

/** Server identity reported in the MCP handshake. */
export const SERVER_NAME = "zylforge-mcp-server";
export const SERVER_VERSION = "0.1.0";

/**
 * Kernel identity string. Mirrors `zylforge_kernel::measurement::KERNEL_ID` so a
 * caller can confirm which geometry engine produced (or would produce) a result.
 */
export const KERNEL_ID = "OCCT 8.0.0 (cadrum 0.8.16)";

/** Maximum characters returned in a single tool response before truncation. */
export const CHARACTER_LIMIT = 25000;

/**
 * Default endpoint for the (roadmap) ZylForge local daemon. The daemon does not
 * exist yet; the HTTP bridge is written against this contract so it works the day
 * the daemon ships. Overridable via the `ZYLFORGE_DAEMON_URL` environment variable.
 */
export const DEFAULT_DAEMON_URL = "http://127.0.0.1:8787";

/**
 * Canonical-bytes domain prefix used by the kernel's approval binding
 * (`PlannedOperation::canonical_bytes`, tag `zylforge.geometry.v1`). Re-implemented
 * in `provenance.ts` so the MCP can compute a provenance hash that is byte-identical
 * to the one the kernel will compute at approval time.
 */
export const GEOMETRY_CANONICAL_TAG = "zylforge.geometry.v1";

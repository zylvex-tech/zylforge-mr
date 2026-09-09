/**
 * Release tools — Ed25519 manufacturing-release certificates.
 *
 *   - verify (READ-ONLY): checks a certificate against a STEP file and returns a
 *     verdict + a plain-language operator message. Mirrors `release_verify_certificate`.
 *   - issue  (MUTATING → PROPOSE-ONLY): issuing a certificate is a privileged,
 *     cryptographic act. The signing key lives only in the workstation credential
 *     vault and the STEP digest is read from disk at signing time — the MCP holds
 *     neither. This tool therefore returns an approval_required envelope; a human
 *     approver signs in the ZylForge app.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { approvalResult, errorResult } from "../result.js";
import type { KernelBridge } from "../transport/kernelBridge.js";
import type { ConstraintVerdict } from "../types.js";
import { registerReadTool } from "./toolkit.js";

const ConstraintVerdictSchema = z.object({
  quantity: z.string().min(1).describe("The engineering quantity, e.g. volume."),
  verdict: z.string().min(1).describe("The verdict string, e.g. satisfied | violated | unknown."),
  value: z.number().finite().optional().describe("Optional measured value."),
  unit: z.string().optional().describe("Optional unit for the value."),
});

export function registerReleaseTools(server: McpServer, bridge: KernelBridge): void {
  registerReadTool(
    server,
    "zylforge_release_verify_certificate",
    {
      title: "Verify release certificate",
      description:
        "Verify an Ed25519 release certificate (JSON or QR payload) against a STEP file on disk. Read-only. " +
        "Returns { verdict, may_manufacture, operator_message }. Only an `authentic` verdict permits machining.",
      inputSchema: {
        certificate: z.string().min(1).describe("Certificate JSON or QR payload string."),
        step_path: z.string().min(1).describe("Absolute path to the STEP file to verify against."),
      },
    },
    async (a) => {
      const result = await bridge.releaseVerifyCertificate(a.certificate, a.step_path);
      return { data: result, structured: result as unknown as Record<string, unknown> };
    }
  );

  // MUTATING (signing) → propose only.
  server.registerTool(
    "zylforge_release_issue_certificate",
    {
      title: "Propose: issue release certificate",
      description:
        "Propose issuing a signed release certificate for an exported STEP file. PROPOSE-ONLY: returns an " +
        "approval_required envelope. The certificate is signed in the ZylForge app with the workstation " +
        "credential-vault key; the STEP SHA-256 is read from disk at signing time, never supplied by the AI.",
      inputSchema: {
        certificate_id: z.string().min(1).describe("Unique certificate id."),
        project_id: z.string().min(1).describe("Project id."),
        model_fingerprint: z.string().min(1).describe("Definition fingerprint of the source model."),
        step_path: z.string().min(1).describe("Absolute path to the exported STEP file."),
        approver_user_id: z.string().min(1).describe("Approver user id."),
        approver_role: z.string().min(1).describe("Approver role, e.g. lead-engineer."),
        constraints: z
          .array(ConstraintVerdictSchema)
          .default([])
          .describe("Constraint verdicts recorded at approval time."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (args): Promise<CallToolResult> => {
      try {
        const envelope = await bridge.proposeReleaseCertificate({
          certificate_id: args.certificate_id,
          project_id: args.project_id,
          model_fingerprint: args.model_fingerprint,
          step_path: args.step_path,
          approver_user_id: args.approver_user_id,
          approver_role: args.approver_role,
          constraints: args.constraints as ConstraintVerdict[],
        });
        return approvalResult(envelope);
      } catch (error) {
        return errorResult(error);
      }
    }
  );
}

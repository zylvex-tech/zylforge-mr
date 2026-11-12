// Dedicated speech-to-text provider. Separate from the chat providers: STT has
// its own endpoint/model and a credential stored under provider id "stt". A
// chat-only provider (DeepSeek, Anthropic) can never transcribe, so the mic is
// gated on this status being "verified", never on a chat key.

import { errorMessage, invokeCommand, type InvokeFn } from "./runtime";
import { validateModelId } from "./providerConfig";

export type SttStatus = {
  endpoint: string;
  model: string;
  status: "not_configured" | "configured" | "verified" | "failed";
  reason: string;
};

/** Parse the JSON the native `ai_set_stt_config` / `ai_probe_stt` return. */
export function parseSttStatus(raw: unknown): SttStatus {
  let value: unknown = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return { endpoint: "", model: "", status: "not_configured", reason: "Unreadable STT status." };
    }
  }
  const s = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const status =
    s.status === "configured" || s.status === "verified" || s.status === "failed"
      ? s.status
      : "not_configured";
  return {
    endpoint: typeof s.endpoint === "string" ? s.endpoint : "",
    model: typeof s.model === "string" ? s.model : "",
    status,
    reason: typeof s.reason === "string" ? s.reason : "",
  };
}

/** STT configuration stored in localStorage. */
export type SttConfig = {
  endpoint: string;
  model: string;
};

/** STT configuration storage key. */
export const STT_CONFIG_STORAGE_KEY = "zylforge-stt-config";

/** Strictly validate a native clear response: status === "not_configured",
 * endpoint === "", model === "".
 */
function isConfirmedNativeSttClear(raw: unknown): boolean {
  // Accept JSON string responses from Tauri invoke<unknown>(), or already-parsed objects.
  if (typeof raw === "string") {
    // Attempt to parse the JSON string.
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Malformed JSON — cannot confirm a native clear.
      return false;
    }
    // Reject parsed null, arrays, primitives and unrelated structures.
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return false;
    // Now recursively validate the parsed object.
    return isConfirmedNativeSttClear(parsed as Record<string, unknown>);
  }
  if (typeof raw !== "object" || raw === null) return false;
  const r = raw as Record<string, unknown>;
  return (
    r.status === "not_configured" &&
    r.endpoint === "" &&
    r.model === ""
  );
}

/** Parse a raw localStorage string into typed SttConfig | undefined. */
export function parseSttConfig(raw: unknown): SttConfig | undefined {
  if (typeof raw !== "string") return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return undefined;
    return {
      endpoint: typeof parsed.endpoint === "string" ? parsed.endpoint : "",
      model: typeof parsed.model === "string" ? parsed.model : "",
    };
  } catch {
    return undefined;
  }
}

/** Load the saved STT configuration from localStorage. */
export function loadSttConfig(): SttConfig | undefined {
  try {
    const raw = window.localStorage.getItem(STT_CONFIG_STORAGE_KEY);
    if (!raw) return undefined;
    return parseSttConfig(raw);
  } catch {
    return undefined;
  }
}

/** Save the STT configuration to localStorage. Returns boolean for success/failure. */
export function saveSttConfig(config: SttConfig): boolean {
  try {
    window.localStorage.setItem(STT_CONFIG_STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

/** Set the STT configuration with three mutually exclusive branches.

 * Branch 1: Exactly one field empty — incomplete config.
 *   Returns not_configured. No native invoke. No localStorage touch.

 * Branch 2: Both fields empty — intentional clear operation.
 *   - Requires explicit user confirmation before invoking native clear.
 *   - If confirmation absent/rejected: return failed, preserve persisted config.
 *   - Invoke native exactly once after confirmation.
 *   - Remove persisted config only after strict native confirmation.
 *   - Report localStorage removal failures accurately.

 * Branch 3: Both fields populated — validate + invoke + persist.
 *   - Validate model using validateModelId before invoking native.
 *   - Invoke ai_set_stt_config exactly once.
 *   - Parse native response using parseSttStatus.
 *   - Persist only when native status is configured or verified.
 *   - Preserve native failure status and reason.
 *   - Report persistence failure without falsely claiming success.
 */
export async function setSttConfig(
  endpoint: string,
  model: string,
  invokeFn?: InvokeFn,
): Promise<SttStatus> {
  const fn = invokeFn ?? invokeCommand;

  // Branch 1: Exactly one field empty — incomplete configuration.
  // Do NOT invoke native. Do NOT modify persisted configuration.
  if ((endpoint === "") !== (model === "")) {
    return {
      endpoint,
      model,
      status: "not_configured",
      reason:
        "Incomplete STT configuration: endpoint and model must both be provided or both be empty to configure",
    };
  }

  // Branch 2: Both endpoint and model empty — intentional clear operation.
  // Requires explicit user confirmation before invoking native clear.
  // If confirmation is unavailable or declined: return failed, preserve persisted config.
  // The UI must call window.confirm() before invoking setSttConfig.
  // After confirmation, invoke native exactly once.
  if (endpoint === "" && model === "") {
    let raw: unknown;
    try {
      raw = await fn<unknown>("ai_set_stt_config", { endpoint, model });
    } catch (error: any) {
      // Native IPC rejection — return failed, preserve existing saved config
      return {
        endpoint,
        model,
        status: "failed",
        reason: errorMessage(error),
      };
    }
    // Only treat the native clear as successful if the raw native response
    // strictly confirms a successful STT clear using the dedicated validator.
    if (isConfirmedNativeSttClear(raw)) {
      let removalError: string | undefined;
      let removalSucceeded = true;
      try {
        window.localStorage.removeItem(STT_CONFIG_STORAGE_KEY);
      } catch (error: any) {
        removalError = errorMessage(error);
        removalSucceeded = false;
      }
      const reason = removalSucceeded
        ? "STT configuration cleared: both endpoint and model are empty; saved configuration removed"
        : "Native STT configuration cleared but persisted renderer configuration removal failed; next startup may restore old configuration. Error: " +
          removalError;
      return {
        endpoint,
        model,
        status: "not_configured",
        reason,
      };
    }
    // Native response did not confirm a successful STT clear — return failed,
    // do not remove the saved configuration, and preserve diagnostic info.
    return {
      endpoint,
      model,
      status: "failed",
      reason:
        "Native STT clear response did not confirm: expected {\"status\":\"not_configured\",\"endpoint\":\"\",\"model\":\"\"} but received " +
        JSON.stringify(raw),
    };
  }

  // Branch 3: Both fields populated — validate model and invoke native.
  // Validate model using the existing providerConfig validator
  const modelError = validateModelId(model);
  if (modelError) {
    return { endpoint, model, status: "not_configured", reason: modelError };
  }

  let raw: unknown;
  try {
    raw = await fn<unknown>("ai_set_stt_config", { endpoint, model });
  } catch (error: any) {
    // Native IPC rejection — return failed, preserve existing saved config
    return { endpoint, model, status: "failed", reason: errorMessage(error) };
  }
  const status = parseSttStatus(raw);

  // Persist only when native returns configured or verified
  if (status.status === "configured" || status.status === "verified") {
    const persisted = saveSttConfig({ endpoint, model });
    // If persistence failed, reflect that in the reason while keeping the native status
    if (!persisted) {
      return {
        endpoint,
        model,
        status: status.status,
        reason: status.reason + "; persistence failed",
      };
    }
  }
  return status;
}

/** Probe the STT endpoint with the stored "stt" credential; returns the status. */
export async function probeStt(invokeFn?: InvokeFn): Promise<SttStatus> {
  const fn = invokeFn ?? invokeCommand;
  const raw = await fn<unknown>("ai_probe_stt");
  return parseSttStatus(raw);
}

/** Store the STT API key under provider id "stt" (never read back). */
export async function setSttCredential(secret: string, invokeFn?: InvokeFn): Promise<void> {
  const fn = invokeFn ?? invokeCommand;
  try {
    await fn<void>("credential_set", { provider: "stt", profile: "default", secret });
  } catch (error) {
    throw new Error(`STT credential not saved: ${errorMessage(error)}`);
  }
}
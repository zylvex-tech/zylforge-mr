// Dedicated speech-to-text provider. Separate from the chat providers: STT has
// its own endpoint/model and a credential stored under provider id "stt". A
// chat-only provider (DeepSeek, Anthropic) can never transcribe, so the mic is
// gated on this status being "verified", never on a chat key.

import { errorMessage, invokeCommand, type InvokeFn } from "./runtime";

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

/** Persist the STT endpoint + model; returns the new status. */
export async function setSttConfig(
  endpoint: string,
  model: string,
  invokeFn?: InvokeFn,
): Promise<SttStatus> {
  const fn = invokeFn ?? invokeCommand;
  const raw = await fn<unknown>("ai_set_stt_config", { endpoint, model });
  return parseSttStatus(raw);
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

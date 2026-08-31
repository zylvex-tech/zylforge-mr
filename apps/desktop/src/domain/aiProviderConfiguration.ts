export type ProviderType = "ollama" | "openai-compatible" | "anthropic-compatible";

export type CredentialStatus = "not_required" | "not_configured" | "configured" | "unknown";

export type ProviderAvailability =
  | "READY"
  | "NOT_CONFIGURED"
  | "UNREACHABLE"
  | "NOT_INSTALLED"
  | "DISABLED"
  | "AUTH_REQUIRED"
  | "ERROR";

export type AIProviderConfiguration = {
  id: string;
  displayName: string;
  type: ProviderType;
  endpoint: string;
  model: string;
  credentialStatus: CredentialStatus;
  enabled: boolean;
};

export type ProviderCapabilityStatus = AIProviderConfiguration & {
  availability: ProviderAvailability;
  ready: boolean;
  capabilities: { offline: boolean; requiresAuth: boolean; structuredOutput: boolean; streaming: boolean };
  lastValidationResult?: string;
};

const PROVIDER_TYPES: ProviderType[] = ["ollama", "openai-compatible", "anthropic-compatible"];

export function validateProviderConfiguration(config: AIProviderConfiguration): string[] {
  const errors: string[] = [];
  if (!config.id.trim()) errors.push("Provider ID is required.");
  if (!config.displayName.trim()) errors.push("Provider name is required.");
  if (!PROVIDER_TYPES.includes(config.type)) errors.push("Provider type is unsupported.");
  try {
    const url = new URL(config.endpoint);
    if (!/^https?:$/.test(url.protocol)) errors.push("Endpoint must use HTTP or HTTPS.");
  } catch {
    errors.push("Endpoint must be a valid HTTP or HTTPS URL.");
  }
  if (!config.model.trim()) errors.push("Model is required.");
  if (config.type === "ollama" && config.credentialStatus !== "not_required") {
    errors.push("Ollama does not use renderer-managed credentials.");
  }
  return errors;
}

export function providerAvailabilityReason(status: ProviderAvailability): string {
  switch (status) {
    case "READY": return "Provider responded and the configured model is available.";
    case "NOT_CONFIGURED": return "Endpoint is reachable, but credentials or the configured model are not available.";
    case "UNREACHABLE": return "Connection failed or the provider is not running.";
    case "NOT_INSTALLED": return "The local provider runtime is not installed.";
    case "DISABLED": return "Provider is disabled by native configuration.";
    case "AUTH_REQUIRED": return "The provider requires credentials held by the native boundary.";
    case "ERROR": return "Provider validation failed; inspect native diagnostics.";
  }
}

export function parseProviderStatuses(raw: string): ProviderCapabilityStatus[] {
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object") throw new Error("invalid provider status response");
  const root = value as { text_intent?: { providers?: unknown[] } };
  if (!Array.isArray(root.text_intent?.providers)) throw new Error("invalid provider status response");
  return root.text_intent.providers.map((item) => {
    if (!item || typeof item !== "object") throw new Error("invalid provider status entry");
    const p = item as Record<string, unknown>;
    const kind = String(p.kind ?? "");
    const type: ProviderType = kind === "local" ? "ollama" : kind === "anthropic" ? "anthropic-compatible" : "openai-compatible";
    const availability = String(p.availability ?? "ERROR") as ProviderAvailability;
    return {
      id: String(p.id ?? ""),
      displayName: String(p.name ?? p.id ?? "Provider"),
      type,
      endpoint: "",
      model: typeof p.model === "string" ? p.model : "",
      credentialStatus: p.requires_auth === true ? "unknown" : "not_required",
      enabled: p.availability !== "DISABLED",
      availability,
      ready: p.ready === true,
      capabilities: {
        offline: p.offline === true,
        requiresAuth: p.requires_auth === true,
        structuredOutput: true,
        streaming: false,
      },
      lastValidationResult: providerAvailabilityReason(availability),
    };
  });
}

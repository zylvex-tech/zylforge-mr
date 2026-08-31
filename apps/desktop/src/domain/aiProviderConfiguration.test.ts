import { describe, expect, it } from "vitest";
import { parseProviderStatuses, providerAvailabilityReason, validateProviderConfiguration, type AIProviderConfiguration } from "./aiProviderConfiguration";

const ollama: AIProviderConfiguration = {
  id: "local-ollama", displayName: "Local (Ollama)", type: "ollama", endpoint: "http://localhost:11434", model: "llama3.1", credentialStatus: "not_required", enabled: true,
};

describe("AI provider configuration boundary", () => {
  it("accepts a valid local provider without credentials", () => expect(validateProviderConfiguration(ollama)).toEqual([]));
  it("rejects invalid endpoints", () => expect(validateProviderConfiguration({ ...ollama, endpoint: "file:///secret" })).toContain("Endpoint must use HTTP or HTTPS."));
  it("does not accept renderer credentials for Ollama", () => expect(validateProviderConfiguration({ ...ollama, credentialStatus: "configured" })).toContain("Ollama does not use renderer-managed credentials."));
  it("parses native status without exposing secrets", () => {
    const statuses = parseProviderStatuses(JSON.stringify({ text_intent: { providers: [{ id: "local-ollama", name: "Local (Ollama)", kind: "local", availability: "UNREACHABLE", ready: false, model: "llama3.1", offline: true, requires_auth: false }] } }));
    expect(statuses[0]).toMatchObject({ id: "local-ollama", availability: "UNREACHABLE", ready: false });
    expect(JSON.stringify(statuses)).not.toContain("api_key");
  });
  it("explains an unavailable provider truthfully", () => expect(providerAvailabilityReason("UNREACHABLE")).toContain("not running"));
});

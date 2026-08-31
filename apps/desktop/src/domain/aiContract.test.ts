import { describe, expect, it } from "vitest";
import {
  buildChatRequest,
  buildGateRequest,
  parseChatSendResponse,
  parseGateResponse,
  isStreamDelta,
  isStreamDone,
  isStreamError,
} from "./aiContract";

describe("AI Engineer wire contract", () => {
  it("builds the chat request shape exactly per contract", () => {
    const request = buildChatRequest(
      [{ role: "user", content: "design a bracket" }],
      "openai",
      "gpt-4o-mini",
      0.3,
    );
    expect(request).toEqual({
      provider: "openai",
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "design a bracket" }],
      temperature: 0.3,
    });
  });

  it("parses a chat response with provenance fields", () => {
    const parsed = parseChatSendResponse({
      reply: "A 100×50×20 mm bracket.",
      provider_id: "template-offline",
      model: null,
      derived_from_model: false,
      is_template: true,
      reason: "deterministic template",
      usage_ms: 3,
    });
    expect(parsed.reply).toBe("A 100×50×20 mm bracket.");
    expect(parsed.is_template).toBe(true);
    expect(parsed.derived_from_model).toBe(false);
    expect(parsed.usage_ms).toBe(3);
  });

  it("rejects malformed chat responses", () => {
    expect(() => parseChatSendResponse({ reply: 42 })).toThrow();
    expect(() => parseChatSendResponse(null)).toThrow();
  });

  it("builds the gate request with the goal as the single requirement", () => {
    const request = buildGateRequest("create a 100x50x20 mm box in aluminium");
    expect(request.goal).toBe("create a 100x50x20 mm box in aluminium");
    expect(request.proposal.name).toContain("100x50x20");
    expect(request.proposal.requirements).toHaveLength(1);
    expect(request.proposal.requirements[0].description).toContain("100x50x20");
    expect(request.proposal.constraints).toEqual([]);
  });

  it("parses gate decisions and rejects unknown decisions", () => {
    const parsed = parseGateResponse({
      decision: "REQUIRES_CLARIFICATION",
      questions: ["What wall thickness?"],
      missing_parameters: ["wall_thickness_mm"],
      evidence: ["goal is under-specified"],
      reason: "needs dimensions",
    });
    expect(parsed.decision).toBe("REQUIRES_CLARIFICATION");
    expect(parsed.questions).toEqual(["What wall thickness?"]);
    expect(parsed.missing_parameters).toEqual(["wall_thickness_mm"]);
    expect(() => parseGateResponse({ decision: "MAYBE" })).toThrow();
  });

  it("guards stream event payloads", () => {
    expect(isStreamDelta({ stream_id: "s1", delta: "abc" })).toBe(true);
    expect(isStreamDelta({ stream_id: "s1" })).toBe(false);
    expect(isStreamDone({ stream_id: "s1", provider_id: "openai" })).toBe(true);
    expect(isStreamError({ stream_id: "s1", error: "boom" })).toBe(true);
    expect(isStreamError({ stream_id: "s1" })).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { parseSttStatus } from "./stt";

describe("parseSttStatus", () => {
  it("parses a verified JSON-string status with endpoint/model", () => {
    const s = parseSttStatus(
      JSON.stringify({ endpoint: "https://api.openai.com/v1", model: "whisper-1", status: "verified", reason: "ok" }),
    );
    expect(s).toEqual({
      endpoint: "https://api.openai.com/v1",
      model: "whisper-1",
      status: "verified",
      reason: "ok",
    });
  });

  it("defaults an unknown status to not_configured", () => {
    const s = parseSttStatus({ endpoint: "x", model: "y", status: "bogus" });
    expect(s.status).toBe("not_configured");
  });

  it("tolerates a non-JSON string without throwing", () => {
    const s = parseSttStatus("not json");
    expect(s.status).toBe("not_configured");
    expect(s.endpoint).toBe("");
  });
});

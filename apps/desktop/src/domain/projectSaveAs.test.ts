import { describe, expect, it } from "vitest";
import { validateSaveAsRequest } from "./projectSaveAs";

const document = JSON.stringify({ schema_version: 2, project_id: "p-1" });

describe("Save As application boundary", () => {
  it("accepts a validated new destination", () => {
    expect(validateSaveAsRequest({ destinationPath: "C:/models/new.zylforge.json", document, overwrite: false }, false)).toEqual({
      status: "SAVED", destinationPath: "C:/models/new.zylforge.json", document,
    });
  });

  it("requires explicit overwrite approval", () => {
    expect(validateSaveAsRequest({ destinationPath: "C:/models/existing.zylforge.json", document, overwrite: false }, true).status).toBe("FAILED");
    expect(validateSaveAsRequest({ destinationPath: "C:/models/existing.zylforge.json", document, overwrite: true }, true).status).toBe("SAVED");
  });

  it("rejects invalid paths and documents without mutating active state", () => {
    expect(validateSaveAsRequest({ destinationPath: "C:/models/new.json", document, overwrite: false })).toMatchObject({ status: "FAILED", code: "INVALID_PATH" });
    expect(validateSaveAsRequest({ destinationPath: "C:/models/new.zylforge.json", document: "{}", overwrite: false })).toMatchObject({ status: "FAILED", code: "INVALID_DOCUMENT" });
  });
});

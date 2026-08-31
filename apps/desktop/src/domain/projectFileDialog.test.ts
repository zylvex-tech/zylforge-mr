import { describe, expect, it } from "vitest";
import { unavailableProjectFileDialogService } from "./projectFileDialog";

describe("project file dialog boundary", () => {
  it("reports capability unavailability without inventing a path or mutating state", async () => {
    await expect(unavailableProjectFileDialogService.openProject()).resolves.toEqual(expect.objectContaining({ status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE" }));
    await expect(unavailableProjectFileDialogService.saveProjectAs()).resolves.toEqual(expect.objectContaining({ status: "UNAVAILABLE", code: "NATIVE_DIALOGS_UNAVAILABLE" }));
  });
});


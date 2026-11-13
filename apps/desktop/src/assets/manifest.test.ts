import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MEDIA, getMedia, missingMedia, placeholderMedia, type MediaEntry } from "./manifest";

// NOTE: do not use `new URL(\`...\${x}\`, import.meta.url)` here — Vite rewrites
// that pattern for asset imports and mangles dynamic segments in tests.
const testDir = dirname(fileURLToPath(import.meta.url));

function diskPath(entry: MediaEntry): string {
  return join(testDir, "../../public", entry.path);
}

describe("media manifest", () => {
  it("has unique ids and every path starts with /media/", () => {
    const ids = new Set<string>();
    for (const entry of MEDIA) {
      expect(ids.has(entry.id), `duplicate id ${entry.id}`).toBe(false);
      ids.add(entry.id);
      expect(entry.path.startsWith("/media/"), `${entry.id} path`).toBe(true);
    }
  });

  it("every entry carries alt text or an explicit decorative note", () => {
    for (const entry of MEDIA) {
      if (entry.alt === "") {
        expect(entry.note, `${entry.id} has empty alt but no note marking it decorative`).toBeTruthy();
      } else {
        expect(entry.alt.length, `${entry.id} alt too short`).toBeGreaterThan(10);
      }
    }
  });

  it("status matches the disk: placeholders and shipped files exist, missing ones do not", () => {
    for (const entry of MEDIA) {
      const onDisk = existsSync(diskPath(entry));
      if (entry.status === "missing") {
        expect(onDisk, `${entry.id} is 'missing' but a file exists at ${entry.path}`).toBe(false);
      } else {
        expect(onDisk, `${entry.id} is '${entry.status}' but no file at ${entry.path}`).toBe(true);
      }
    }
  });

  it("real-screenshot slots are never filled with generated art", () => {
    const shots = MEDIA.filter((entry) => entry.placement === "figure");
    expect(shots.length).toBeGreaterThan(0);
    for (const shot of shots) {
      expect(shot.status, `${shot.id} must stay 'missing' until a real capture lands`).toBe("missing");
    }
  });

  it("hero slots are not lazy; everything below the fold is", () => {
    expect(getMedia("brand-hero-welcome")?.lazy).toBe(false);
    expect(getMedia("brand-auth-bg")?.lazy).toBe(false);
    expect(getMedia("section-tutorials")?.lazy).toBe(true);
    expect(getMedia("cover-first-project")?.lazy).toBe(true);
  });

  it("every help section slug has a banner entry", () => {
    const slugs = [
      "tutorials", "learning", "user-guide", "manuals", "documentation", "concepts",
      "commands", "api", "ai-guide", "troubleshooting", "whats-new", "release-notes",
      "report", "shortcuts", "diagnostics",
    ];
    for (const slug of slugs) {
      expect(getMedia(`section-${slug}`), `missing banner for ${slug}`).toBeDefined();
    }
  });

  it("every tutorial cover slug has a cover entry; 17 of 29 covers shipped in Step 4", () => {
    const covers = MEDIA.filter((entry) => entry.placement === "cover");
    expect(covers.length).toBe(29);
    const placeholderCovers = placeholderMedia().filter((entry) => entry.placement === "cover");
    expect(placeholderCovers.length).toBe(12);
  });

  it("lists exact final filenames for everything still missing", () => {
    const missing = missingMedia();
    expect(missing.length).toBeGreaterThan(0);
    for (const entry of missing) {
      expect(entry.path, `${entry.id} filename`).toMatch(/\.(png|webp|jpg|webm|mp4)$/);
    }
  });

  it("ships video slots with posters", () => {
    expect(getMedia("poster-hero-loop")).toBeDefined();
    expect(getMedia("poster-splash-intro")).toBeDefined();
    expect(getMedia("video-hero-loop")).toBeDefined();
    expect(getMedia("video-splash-intro")).toBeDefined();
  });
});

/**
 * One-off importer: converts reviewed concept JPEGs into shippable WebP.
 *
 * Why this exists
 * ---------------
 * `scripts/verify-static.mjs` asserts that no `.jpeg`/`.jpg` file ever ships in
 * `dist`. Generated concept artwork therefore has to be transcoded before it can
 * be referenced from a page. This script performs that transcode only.
 *
 * It does NOT decide what is publishable. Each entry below was reviewed by hand
 * and is registered with full provenance in `src/content/media-manifest.ts`.
 *
 * Excluded on review (kept out deliberately, do not re-add without new review):
 *   - Machined "Z" logo study ............ generated wordmark; brand logo must
 *                                          come from reviewed source artwork.
 *   - Rocket static-fire frame ........... fabricated telemetry readouts and a
 *                                          third-party company name.
 *   - Turbine CAD / FEA colour frames .... fabricated FEA colour plots.
 *   - ZylForge workflow dashboard ........ impersonates a runtime UI screen.
 *   - Exploded rocket engine ............. third-party company branding.
 *   - Amara / Malik sheets ............... annotated character design sheets.
 *   - AR TIG welding frame ............... fabricated process parameters and an
 *                                          invented "penetration: acceptable"
 *                                          inspection verdict.
 *
 * Usage: node scripts/import-media.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const FFMPEG =
  process.env.ZF_FFMPEG ||
  "C:/ffmpeg2/ffmpeg-2025-11-24-git-c732564d2e-full_build/bin/ffmpeg.exe";

const MEDIA = "public/media";

/** match: unique substring of the source filename. */
const PLAN = [
  // ---- Home hero -------------------------------------------------------
  {
    match: "Man_standing_before_laboratory",
    out: "hero/engineering-laboratory-sunset.webp",
  },
  {
    match: "African_engineering_institute",
    out: "hero/engineering-team-robotics.webp",
  },
  {
    match: "Malik_and_Amara_collaborating",
    out: "hero/engineering-pair-review.webp",
  },
  // ---- Engineering -----------------------------------------------------
  {
    match: "Mathematics_transitions_into_eng",
    out: "engineering/lattice-structure-study.webp",
  },
  {
    match: "Robotic_arms_welding_steel_chassis",
    out: "engineering/robotic-welding-cell.webp",
  },
  {
    match: "Steel_part_lifecycle_stages",
    out: "engineering/part-lifecycle-stages.webp",
    // Drop the burnt-in caption strip so no process wording is implied.
    crop: "crop=2752:1400:0:0",
  },
  // ---- Learn -----------------------------------------------------------
  {
    match: "Students_using_AR_visors",
    out: "learn/students-ar-workshop.webp",
  },
  // ---- Services --------------------------------------------------------
  {
    match: "Aerospace_component_finished_by",
    out: "services/cnc-machining-coolant.webp",
  },
  {
    match: "Engineering_institute_with_proto",
    out: "services/institute-campus-prototyping.webp",
  },
  {
    match: "Satellite_assembly_cleanroom",
    out: "services/cleanroom-assembly.webp",
  },
];

function listSourceDirs() {
  return ["hero", "engineering", "learn", "services"].map((d) =>
    join(MEDIA, d),
  );
}

const all = [];
for (const dir of listSourceDirs()) {
  if (!existsSync(dir)) continue;
  for (const name of execFileSync("node", [
    "-e",
    `process.stdout.write(require('fs').readdirSync(${JSON.stringify(dir)}).join('\\n'))`,
  ])
    .toString()
    .split("\n")
    .filter(Boolean))
    all.push({ dir, name, path: join(dir, name) });
}

let converted = 0;
for (const item of PLAN) {
  const hit = all.find((f) => f.name.includes(item.match));
  if (!hit) {
    console.warn(`SKIP (no source match): ${item.match}`);
    continue;
  }
  const dest = join(MEDIA, item.out);
  mkdirSync(dirname(dest), { recursive: true });
  const vf = [item.crop, "scale='min(1600,iw)':-2"].filter(Boolean).join(",");
  execFileSync(FFMPEG, [
    "-v",
    "error",
    "-y",
    "-i",
    hit.path,
    "-vf",
    vf,
    "-c:v",
    "libwebp",
    "-quality",
    "80",
    "-compression_level",
    "6",
    dest,
  ]);
  const kb = (statSync(dest).size / 1024).toFixed(0);
  console.log(`${item.out}  <-  ${hit.name}  (${kb} kB)`);
  converted += 1;
}
console.log(`\nConverted ${converted} of ${PLAN.length} planned assets.`);

/**
 * Import the approved local-RC motion derivatives into the website.
 *
 * Read-only with respect to the media staging package. Copies only the 720p
 * WebM/MP4 derivatives whose owner intake verdict permits local-RC use, and
 * extracts a first-frame poster from each derivative.
 *
 * Never copies: raw originals, seam previews, contact sheets, extracted
 * frames, JPEG posters, or superseded assets.
 *
 * Run: node scripts/import-motion.mjs
 */
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  statSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const STAGING =
  "C:/Projects/zylforge-media-staging/assets/motion/owner-supplied/review";
const DERIV = join(STAGING, "derivatives");
const OUT = "public/media/motion";
const FFMPEG =
  "C:/ffmpeg2/ffmpeg-2025-11-24-git-c732564d2e-full_build/bin/ffmpeg.exe";
const FFPROBE =
  "C:/ffmpeg2/ffmpeg-2025-11-24-git-c732564d2e-full_build/bin/ffprobe.exe";

/**
 * Each entry maps a staging derivative stem to a shipped website name and the
 * owner intake verdict that authorises it.
 */
const FAMILIES = [
  {
    stem: "01-global-engineering-dark-720p",
    out: "ambient-dark",
    family: "Global engineering dark",
    verdict: "OWNER_MEDIA_APPROVED_FOR_LOCAL_RC",
    placement: "AMBIENT_BACKGROUND",
    sourceId: "OWNER-M01",
    loopVerdict: "SEAMLESS",
    loopable: true,
    caption: "Concept visual — owner-supplied generated media",
  },
  {
    stem: "07-global-engineering-light-720p",
    out: "ambient-light",
    family: "Global engineering light",
    verdict: "OWNER_MEDIA_APPROVED_FOR_LOCAL_RC",
    placement: "AMBIENT_BACKGROUND",
    sourceId: "OWNER-M07",
    loopVerdict: "SEAMLESS",
    loopable: true,
    caption: "Concept visual — owner-supplied generated media",
  },
  {
    stem: "02-fabrication-job-pack-720p",
    out: "job-pack",
    family: "Fabrication Job Pack",
    verdict: "OWNER_MEDIA_INLINE_ONLY",
    placement: "INLINE_EDITORIAL",
    sourceId: "OWNER-M02",
    loopVerdict: "ACCEPTABLE_WITH_CROSSFADE",
    loopable: false,
    caption: "Concept illustration — not an issued fabrication pack",
  },
  {
    stem: "03-cad-to-physical-720p",
    out: "cad-to-physical",
    family: "CAD to physical",
    verdict: "OWNER_MEDIA_INLINE_ONLY",
    placement: "INLINE_CONCEPT",
    sourceId: "OWNER-M03",
    loopVerdict: "NOT_LOOPABLE",
    loopable: false,
    caption: "Concept illustration — no validated geometry claim",
  },
  {
    stem: "04-zylcode-evidence-flow-720p",
    out: "zylcode",
    family: "ZylCode evidence flow",
    verdict: "OWNER_MEDIA_GALLERY_ONLY",
    placement: "GALLERY_ONLY",
    sourceId: "OWNER-M04",
    loopVerdict: "NOT_LOOPABLE",
    loopable: false,
    caption:
      "Concept visual — no execution, Proof Engine, R3 or availability claim",
  },
  {
    stem: "05-learn-engineering-720p",
    out: "learn",
    family: "Learn engineering",
    verdict: "OWNER_MEDIA_INLINE_ONLY",
    placement: "INLINE_EDITORIAL",
    sourceId: "OWNER-M05",
    loopVerdict: "NOT_LOOPABLE",
    loopable: false,
    caption: "Editorial illustration — not app runtime or programme proof",
  },
  {
    stem: "06-aeri-opportunity-720p",
    out: "aeri",
    family: "AERI opportunity",
    verdict: "OWNER_MEDIA_INLINE_ONLY",
    placement: "INLINE_EDITORIAL_ILLUSTRATION",
    sourceId: "OWNER-M06",
    loopVerdict: "NOT_LOOPABLE",
    loopable: false,
    caption: "Editorial illustration — not a real event or participant record",
  },
];

const sha = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
const bytes = (file) => statSync(file).size;

function probe(file) {
  const raw = execFileSync(FFPROBE, [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-show_entries",
    "stream=width,height,r_frame_rate,codec_name,nb_frames",
    "-show_entries",
    "format=duration,bit_rate",
    "-of",
    "json",
    file,
  ]);
  const j = JSON.parse(raw.toString("utf8"));
  const s = j.streams[0];
  return {
    width: s.width,
    height: s.height,
    codec: s.codec_name,
    fps: s.r_frame_rate,
    frames: s.nb_frames ? Number(s.nb_frames) : null,
    durationSeconds: Number(Number(j.format.duration).toFixed(3)),
    bitrate: Number(j.format.bit_rate),
  };
}

function audioStreams(file) {
  const raw = execFileSync(FFPROBE, [
    "-v",
    "error",
    "-select_streams",
    "a",
    "-show_entries",
    "stream=index",
    "-of",
    "json",
    file,
  ]);
  return JSON.parse(raw.toString("utf8")).streams.length;
}

mkdirSync(OUT, { recursive: true });

const records = [];
for (const f of FAMILIES) {
  const webm = join(DERIV, `${f.stem}.webm`);
  const mp4 = join(DERIV, `${f.stem}.mp4`);
  for (const p of [webm, mp4]) {
    if (!existsSync(p)) throw new Error(`Missing derivative: ${p}`);
  }

  const meta = probe(mp4);
  const audio = audioStreams(mp4);
  if (audio !== 0) {
    throw new Error(`${f.stem} still carries ${audio} audio stream(s)`);
  }

  const outWebm = join(OUT, `${f.out}.webm`);
  const outMp4 = join(OUT, `${f.out}.mp4`);
  const outPoster = join(OUT, `${f.out}-poster.webp`);

  copyFileSync(webm, outWebm);
  copyFileSync(mp4, outMp4);

  // First-frame poster, extracted from the approved derivative itself.
  execFileSync(
    FFMPEG,
    [
      "-v",
      "error",
      "-y",
      "-i",
      mp4,
      "-frames:v",
      "1",
      "-vf",
      `scale=${meta.width}:${meta.height}`,
      "-c:v",
      "libwebp",
      "-quality",
      "78",
      outPoster,
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );

  records.push({
    id: f.out,
    sourceId: f.sourceId,
    family: f.family,
    verdict: f.verdict,
    placement: f.placement,
    loopVerdict: f.loopVerdict,
    loopable: f.loopable,
    caption: f.caption,
    width: meta.width,
    height: meta.height,
    durationSeconds: meta.durationSeconds,
    audioStreams: audio,
    productionEligibility: false,
    files: {
      webm: {
        path: `/media/motion/${f.out}.webm`,
        bytes: bytes(outWebm),
        sha256: sha(outWebm),
        sourcePath: `assets/motion/owner-supplied/review/derivatives/${f.stem}.webm`,
        sourceSha256: sha(webm),
      },
      mp4: {
        path: `/media/motion/${f.out}.mp4`,
        bytes: bytes(outMp4),
        sha256: sha(outMp4),
        sourcePath: `assets/motion/owner-supplied/review/derivatives/${f.stem}.mp4`,
        sourceSha256: sha(mp4),
      },
      poster: {
        path: `/media/motion/${f.out}-poster.webp`,
        bytes: bytes(outPoster),
        sha256: sha(outPoster),
        derivedFrom: `${f.stem}.mp4 first frame`,
      },
    },
  });
}

const totalBytes = records.reduce(
  (a, r) => a + r.files.webm.bytes + r.files.mp4.bytes + r.files.poster.bytes,
  0,
);

const manifest = {
  generatedAt: new Date().toISOString(),
  stagingPackage: "C:/Projects/zylforge-media-staging",
  note:
    "Owner-supplied generated media. Production eligibility false for every item. " +
    "Local release candidate use only.",
  totals: {
    families: records.length,
    videoBytes: records.reduce(
      (a, r) => a + r.files.webm.bytes + r.files.mp4.bytes,
      0,
    ),
    posterBytes: records.reduce((a, r) => a + r.files.poster.bytes, 0),
    totalBytes,
  },
  records,
};

writeFileSync(
  "../../docs/website/evidence/motion-manifest.json",
  JSON.stringify(manifest, null, 2) + "\n",
);

console.log(`Imported ${records.length} motion families`);
for (const r of records) {
  console.log(
    `  ${r.id.padEnd(16)} ${String(r.files.webm.bytes).padStart(7)} webm  ` +
      `${String(r.files.mp4.bytes).padStart(7)} mp4  ` +
      `${String(r.files.poster.bytes).padStart(6)} poster  ` +
      `${r.width}x${r.height} ${r.durationSeconds}s audio:${r.audioStreams}  ${r.verdict}`,
  );
}
console.log(`Total shipped motion bytes: ${totalBytes}`);

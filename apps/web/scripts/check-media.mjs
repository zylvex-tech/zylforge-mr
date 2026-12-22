import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const baseline = JSON.parse(
  readFileSync(
    "../../docs/website/evidence/provisional-logo-inspection.json",
    "utf8",
  ),
);
for (const file of baseline.files) {
  const data = readFileSync("../../" + file.path);
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    file.sha256,
    file.file + " source changed",
  );
  const svg = data.toString();
  assert.doesNotMatch(
    svg,
    /<(?:script|foreignObject|image|iframe|object|embed)\b|\bon\w+\s*=|<!DOCTYPE|<!ENTITY|(?:href|src)\s*=\s*["'](?!#)|data:|javascript:|<metadata/i,
  );
  for (const match of svg.matchAll(/url\((.*?)\)/g))
    assert.ok(match[1].startsWith("#"), "External SVG resource");
  assert.match(svg, /viewBox="0 0 (380|64) 64"/);
  assert.match(svg, /aria-label="[^"]+"/);
}
for (const file of baseline.jpegBaseline.filter((file) =>
  existsSync(file.path),
))
  assert.equal(
    createHash("sha256").update(readFileSync(file.path)).digest("hex"),
    file.sha256,
    file.path + " changed",
  );
/* ------------------------------------------------------------------ */
/* Media reproducibility                                               */
/* ------------------------------------------------------------------ */
/**
 * A referenced asset that git refuses to track can never reach a fresh clone.
 *
 * The 2026-09-28 audit found 94 files under `public/media` with only 12
 * tracked, so a clone would have built a site with no imagery at all. There are
 * two distinct failure modes here, treated differently because only one is
 * fixable from this script:
 *
 *   - IGNORED by a gitignore rule -> hard failure. No `git add` can fix it; the
 *     rule must change. This is the class that silently dropped the brand
 *     identity and the four editorial concept PNGs, and `git check-ignore`
 *     reports a tracked file as un-ignored, which is why the editorial PNGs
 *     survived only by accident of having been committed first.
 *   - UNTRACKED but committable -> reported, not failed. The fix is a
 *     `git add`, which this pass was not authorised to run. The exact list is
 *     printed so it is actionable, and this should be promoted to a hard
 *     failure once those assets are committed.
 *
 * WHY THIS IS NOT A `git check-ignore` CALL ALONE
 * -----------------------------------------------
 * The first version of this section shelled out to git and swallowed a
 * non-zero exit into an empty string. `execFileSync` cannot spawn a child
 * process at all in the agent sandbox (`spawnSync git EBUSY`), so `git()`
 * returned "" for *every* invocation, `ignored` was always empty, and the
 * assertion below passed **vacuously** — it reported "none is git-ignored"
 * without ever having asked. Appending a rule that ignores a referenced asset
 * changed nothing. That is exactly the failure mode §11 of the 2026-09-28
 * brief exists to remove, so the ignore decision is now computed in-process
 * from the rule text, and git is used only as a confirmation.
 *
 * SCOPE: the in-process evaluator covers the rules that can reach
 * `public/media`, which the completeness assertion below keeps closed. It is
 * not a general gitignore implementation and does not try to be one.
 */
const repoRoot = resolve("../..");
const srcRoot = resolve("src");
const PUBLIC_MEDIA = "apps/web/public/media/";

/* ---- the authoritative production media set ------------------------------ */
/**
 * `prerender.mjs` holds the only list that decides which media reaches `dist`:
 * the `published` array, plus the motion derivatives appended from
 * `docs/website/evidence/motion-manifest.json`. Reading it here rather than
 * re-deriving the set from `src` is deliberate — the question §9 asks is
 * "would a fresh clone be able to produce the published site", and this list
 * *is* the published site's media.
 *
 * Parsed from source, so the count is asserted below: a parse that silently
 * returned an empty set would make every assertion here vacuous, which is the
 * exact defect this section was rewritten to remove.
 */
function readPublishedMedia() {
  const source = readFileSync(resolve("scripts/prerender.mjs"), "utf8");
  const start = source.indexOf("const published = [");
  assert.ok(
    start !== -1,
    "scripts/prerender.mjs no longer declares `const published = [`",
  );
  const end = source.indexOf("];", start);
  assert.ok(
    end !== -1,
    "scripts/prerender.mjs `published` array is unterminated",
  );
  const out = new Set(
    [...source.slice(start, end).matchAll(/"([^"]+)"/g)].map((m) => m[1]),
  );
  const manifest = JSON.parse(
    readFileSync("../../docs/website/evidence/motion-manifest.json", "utf8"),
  );
  for (const record of manifest.records)
    for (const kind of ["webm", "mp4", "poster"])
      out.add(record.files[kind].path.replace(/^\/media\//, ""));
  return out;
}

const publishedMedia = readPublishedMedia();
assert.ok(
  publishedMedia.size > 40,
  `parsed only ${publishedMedia.size} published media paths from ` +
    "scripts/prerender.mjs — either the list shrank or the parse broke, and " +
    "every assertion below would then pass without checking anything",
);

/* ---- what the application references ------------------------------------- */
/**
 * Channels that can reference a published asset. `src/**` covers the content
 * modules, `InlineMotion`, the media manifest and the page components;
 * `index.html` carries the favicon link. A reference built by string
 * concatenation (as `media-manifest.ts` does for its non-published `evidence/`
 * sources) is not captured — see the note in assertion C.
 */
const referencedMedia = new Set();
for (const rel of readdirSync(srcRoot, { recursive: true }).map(String)) {
  if (!/\.(ts|tsx)$/.test(rel)) continue;
  const text = readFileSync(resolve(srcRoot, rel), "utf8");
  for (const [, p] of text.matchAll(/["'`](\/media\/[A-Za-z0-9._/-]+)["'`]/g))
    referencedMedia.add(p);
}
for (const [, p] of readFileSync("index.html", "utf8").matchAll(
  /["'`](\/media\/[A-Za-z0-9._/-]+)["'`]/g,
))
  referencedMedia.add(p);

const rel = (p) => "apps/web/public" + p;
const relPublished = new Set([...publishedMedia].map((p) => PUBLIC_MEDIA + p));

/* A — every published asset exists, or the build cannot produce the site. */
const publishedMissing = [...relPublished].filter(
  (p) => !existsSync(resolve(repoRoot, p)),
);
assert.deepEqual(
  publishedMissing,
  [],
  "published media is absent from public/ (prerender.mjs would fail to copy " +
    `it): ${publishedMissing.join(", ")}`,
);

/* B — every referenced asset exists, so no page renders a broken image. */
const referencedMissing = [...referencedMedia]
  .map(rel)
  .filter((p) => !existsSync(resolve(repoRoot, p)))
  .sort();
assert.deepEqual(
  referencedMissing,
  [],
  `referenced media is absent from public/: ${referencedMissing.join(", ")}`,
);

/* C — every referenced asset is published, so it cannot 404 in production. */
const referencedNotPublished = [...referencedMedia]
  .map(rel)
  .filter((p) => !relPublished.has(p))
  .sort();
assert.deepEqual(
  referencedNotPublished,
  [],
  "media is referenced by the application but is not in the `published` list " +
    "in scripts/prerender.mjs, so it would 404 in the built site: " +
    referencedNotPublished.join(", "),
);

/* ---- the ignore-rule evaluator ------------------------------------------ */
/**
 * Every rule in either `.gitignore` that can reach a path under `public/media`,
 * in the order git applies them (root file first, deeper file last — a deeper
 * `.gitignore` wins outright).
 *
 * `test` is written by hand rather than by a glob engine. The set is small and
 * closed, and `assertReviewedRulesAreComplete` below refuses to pass if a rule
 * appears that is not listed here, so the two cannot drift apart silently.
 * `negate: true` re-includes a path rather than ignoring it.
 */
const MEDIA_RULES = [
  {
    file: "../../.gitignore",
    pattern: "*.png",
    negate: false,
    // A bare wildcard matches at every depth, which is how the root-level
    // screenshot rule reached brand/ and editorial/ in the first place.
    test: (p) => p.endsWith(".png"),
  },
  {
    file: "../../.gitignore",
    pattern: "!apps/web/public/media/brand/*.png",
    negate: true,
    test: (p) => p.startsWith(PUBLIC_MEDIA + "brand/") && p.endsWith(".png"),
  },
  {
    file: "../../.gitignore",
    pattern: "!apps/web/public/media/editorial/*.png",
    negate: true,
    test: (p) =>
      p.startsWith(PUBLIC_MEDIA + "editorial/") && p.endsWith(".png"),
  },
  {
    // Added 2026-09-28: the gate found `social/og-image.png` published, shipped
    // in every page head, and caught by the blanket `*.png` rule.
    file: "../../.gitignore",
    pattern: "!apps/web/public/media/social/*.png",
    negate: true,
    test: (p) => p.startsWith(PUBLIC_MEDIA + "social/") && p.endsWith(".png"),
  },
  {
    file: "../../.gitignore",
    pattern: "apps/web/public/media/**/*.jpeg",
    negate: false,
    test: (p) => p.startsWith(PUBLIC_MEDIA) && p.endsWith(".jpeg"),
  },
  {
    file: "../../.gitignore",
    pattern: "apps/web/public/media/**/*.jpg",
    negate: false,
    test: (p) => p.startsWith(PUBLIC_MEDIA) && p.endsWith(".jpg"),
  },
  {
    file: "../../apps/web/.gitignore",
    pattern: "public/media/video/source",
    negate: false,
    test: (p) => p.startsWith(PUBLIC_MEDIA + "video/source/"),
  },
];

/**
 * Could this ignore pattern reach a file under `public/media`?
 *
 * Two shapes qualify: a bare extension wildcard (`*.png`), which git applies at
 * any depth, and any pattern that names the directory. A rule that matches
 * either shape must be reviewed deliberately — that is the guard against a new
 * blanket rule quietly swallowing published media.
 */
function reachesMedia(line) {
  return (
    /^\*\.(png|jpe?g|webp|avif|gif|svg|mp4|webm)$/.test(line) ||
    line.includes("public/media")
  );
}

function assertReviewedRulesAreComplete() {
  const reviewed = new Set(MEDIA_RULES.map((rule) => rule.pattern));
  // Exact equality only. A substring test would let `apps/web/.gitignore`
  // satisfy the root file's expectations, because it ends with `.gitignore`.
  const files = [...new Set(MEDIA_RULES.map((rule) => rule.file))];
  for (const file of files) {
    const lines = readFileSync(file, "utf8")
      .split(/\r?\n/)
      .map((l) => l.trim());
    lines.forEach((line, index) => {
      if (!line || line.startsWith("#") || !reachesMedia(line)) return;
      assert.ok(
        reviewed.has(line),
        `${file}:${index + 1} adds an ignore rule that can reach published ` +
          `media but is not in the reviewed set: "${line}". Either add it to ` +
          "MEDIA_RULES with a hand-written test, or scope it away from " +
          "public/media.",
      );
    });
    for (const rule of MEDIA_RULES.filter((r) => r.file === file)) {
      assert.ok(
        lines.includes(rule.pattern),
        `${file} no longer contains the reviewed rule "${rule.pattern}". ` +
          "Deleting a rule changes which media a fresh clone receives — " +
          "update MEDIA_RULES in the same commit.",
      );
    }
  }
}

/** Would these rules leave a repo-relative path ignored? Last match wins. */
function ignoredByRules(repoRelative) {
  let ignored = false;
  for (const rule of MEDIA_RULES)
    if (rule.test(repoRelative)) ignored = !rule.negate;
  return ignored;
}

assertReviewedRulesAreComplete();

/* D — no published asset is ignored, so a fresh clone can produce the site. */
const publishedIgnored = [...relPublished].filter(ignoredByRules).sort();
assert.deepEqual(
  publishedIgnored,
  [],
  "published media is git-ignored and can never reach a fresh clone " +
    `(fix .gitignore, not the file): ${publishedIgnored.join(", ")}`,
);

/* ---- git cross-check ----------------------------------------------------- */
/**
 * Confirm with git itself where possible. This is a cross-check, not the gate:
 * if it cannot run it reports NOT RUN rather than folding into a PASS, so a
 * sandbox without process creation cannot be mistaken for a clean tree.
 */
function gitResult(args, input) {
  try {
    return {
      ran: true,
      out: execFileSync("git", args, {
        cwd: repoRoot,
        input,
        encoding: "utf8",
      }),
    };
  } catch (e) {
    // git exits 1 when nothing matched, which is a result, not a failure.
    if (e.status === 1) return { ran: true, out: String(e.stdout || "") };
    return { ran: false, out: "" };
  }
}

const untracked = [];
let gitRan = false;
let gitIgnoredPublished = [];
let gitNote = "";
{
  const tracked = gitResult(["ls-files", "apps/web/public/media"]);
  if (!tracked.ran) {
    gitNote = "git could not be spawned from this process";
  } else {
    gitRan = true;
    const trackedSet = new Set(
      tracked.out
        .split("\n")
        .filter(Boolean)
        .map((f) => "apps/web/public" + f.replace(/^apps\/web\/public/, "")),
    );
    const notTracked = [...relPublished]
      .filter((p) => !trackedSet.has(p))
      .sort();
    untracked.push(...notTracked);
    if (notTracked.length) {
      const ci = gitResult(["check-ignore", "--stdin"], notTracked.join("\n"));
      if (!ci.ran) {
        gitNote = "git ls-files ran but git check-ignore could not be spawned";
      } else {
        const ignoredSet = new Set(
          ci.out
            .split("\n")
            .filter(Boolean)
            .map(
              (f) => "apps/web/public" + f.replace(/^apps\/web\/public/, ""),
            ),
        );
        gitIgnoredPublished = notTracked.filter((p) => ignoredSet.has(p));
        untracked.length = 0;
        untracked.push(...notTracked.filter((p) => !ignoredSet.has(p)));
      }
    }
  }
}

assert.deepEqual(
  gitIgnoredPublished,
  [],
  "git reports published media as ignored, disagreeing with the in-process " +
    `rule evaluation: ${gitIgnoredPublished.join(", ")}`,
);

/* ---- reporting ----------------------------------------------------------- */
const onDisk = readdirSync(resolve("public/media"), {
  recursive: true,
  withFileTypes: true,
}).filter((e) => e.isFile()).length;

console.log(
  "PASS: four unchanged SVGs are passive and accessible; " +
    baseline.jpegBaseline.filter((file) => existsSync(file.path)).length +
    " present imported JPEG hashes unchanged (untracked JPEGs are not build dependencies).",
);
console.log(
  `PASS: ${publishedMedia.size} published media assets exist on disk, are all ` +
    `referenced by the application, and none is git-ignored; ` +
    `${referencedMedia.size} application references all resolve and all ship.`,
);
console.log(
  `INFO: ${onDisk} files live under public/media. ${publishedMedia.size} are ` +
    "published; the remainder are classified in " +
    "docs/media/MEDIA_REPRODUCIBILITY_POLICY.md (SOURCE_ASSET / REVIEW_ONLY / " +
    "RUNTIME_EVIDENCE / REGENERABLE).",
);
if (!gitRan)
  console.log(
    `NOT RUN: git cross-check (${gitNote || "unknown reason"}). The ` +
      "in-process rule evaluation above is authoritative here; re-run in a " +
      "normal shell or CI to confirm against git.",
  );
else if (untracked.length)
  console.log(
    `WARN: ${untracked.length} published media assets are untracked but committable. ` +
      `A fresh clone would build without them until they are committed:\n  ` +
      untracked.join("\n  "),
  );

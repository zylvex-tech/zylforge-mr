# Media reproducibility policy

**Status:** `SCAFFOLD` — the policy is implemented and enforced by a gate; the
underlying asset-commitment defect it describes is **not** fixed, because
committing was outside the authority of the 2026-09-28 pass.
**Owner input required:** yes — see §8.
**Measured:** 2026-09-28, working tree at the time of writing, `apps/web` build
unchanged. Every number below is a count, not an estimate.

---

## 1. What this document decides

Which files under `apps/web/public/media/` must be present in a fresh clone for
the published site to build, which must not be, and how that is enforced.

The defect it closes: a *blanket* rule in `.gitignore` (`*.png`, aimed at
root-level audit screenshots) also matches PNGs in every subdirectory. Three
published directories were caught by it. They are present on the owner's disk
and in the deployed build, so nothing looked wrong — but a fresh clone would
have had no site identity, no OpenGraph card and no editorial imagery. None of
those assets is reproducible from source.

---

## 2. Measured state

| Quantity | Count |
| --- | --- |
| Files under `apps/web/public/media/` | **94** |
| Assets copied into `dist/` by `prerender.mjs` (**published**) | **55** |
| Published assets already tracked in git | **8** |
| **Published assets not tracked in git** | **47** |
| Tracked files under `public/media/` in total | **12** |
| Files ignored by `.gitignore` under `public/media/` | **32** |
| Files untracked but committable | **50** |
| Ignored bytes | ≈130 MB |

`47 of 55 published assets are uncommitted.` That is the exposure this policy
exists to make visible. It is a **reproducibility defect, not a build defect** —
today's build is correct, and a fresh clone's build would not be.

The published set is read from `prerender.mjs` (`const published = [`, plus the
motion derivatives appended from `docs/website/evidence/motion-manifest.json`).
That list — not the set of paths referenced in `src/` — is the definition of
"production-required", because it is what the build actually copies.

---

## 3. Classification

Every one of the 94 files carries exactly one class. The counts sum to 94.

### 3.1 `PRODUCTION_DERIVATIVE` — 55 files

Reviewed, transcoded assets that `prerender.mjs` copies into `dist/`. The site
references each one. **These must be committed.** 8 are tracked; 47 are not.

`brand/` (8) · `editorial/` (4) · `generated/` (8) · `hero/` (3) ·
`engineering/` (3) · `learn/` (1) · `services/` (3) · `motion/` (21) ·
`social/` (1) · `video/` (2).

### 3.2 `SOURCE_ASSET` — 7 files

Higher-fidelity inputs to a published derivative. Not read by any build step;
not required in a clone. **Not committed, by policy.**

- `generated/*.png` (6) — the pre-compression sources of the published `.webp`
  derivatives. These are model output: regeneration is *not* deterministic, so
  they are **not** classed `REGENERABLE`. Losing them loses the ability to
  re-derive a derivative at a different quality or crop, nothing more.
- `video/source/zylvex-brand-film-clean.mp4` (1) — 60 MB master. Excluded by
  `apps/web/.gitignore` (`public/media/video/source`), deliberately, as a
  repository-size decision. The published 720p derivative beside it is tracked.

### 3.3 `REVIEW_ONLY` — 22 files

Private provenance sources and working notes. Never published — `verify-static.mjs`
fails the build if a `.jpeg`/`.jpg` reaches `dist`. **Not committed.**

- 19 `.jpeg` files under `engineering/`, `hero/`, `learn/`, `services/` —
  unedited model output kept locally for content review. The reviewed,
  transcoded `.webp` beside each is the published asset.
- `logo-candidates/zylforge-local-candidate.png`,
  `logo-candidates/zylcode-local-candidate.png` — local visual-review candidates,
  not approved identity, must not replace the registered marks.
- `logo-candidates/README.md` — the note explaining the above.

### 3.4 `RUNTIME_EVIDENCE` — 4 files

`evidence/Zylforge1.png` · `evidence/ZylforgeCollatzz.png` ·
`evidence/ZylforgeHarmoniaXR.png` · `evidence/ZylforgePrecisionMusic.png`

Registered in `src/content/media-manifest.ts` with
`evidenceStatus: UNVERIFIED` and `claimSupported: None — provenance unverified`.
They are **not published** and must never be presented as ZylForge product
evidence. Two of the four names match unrelated products.

They are currently caught by the blanket `*.png` rule, i.e. a clone loses them.
Because their provenance is unverified and their claim value is `None`, being
ignored is *not* a defect against the published site — but it does mean the
repository cannot reproduce them either. **Owner decision required (§8).**

> Additional finding: `Zylforge1.png` and `ZylforgeHarmoniaXR.png` are
> **byte-identical** (`sha256 e7116881…0990`). Two of the four registered
> evidence slots are the same file under different names.

### 3.5 `ORPHAN` — 2 files

`generated/learning-ecosystem-concept.webp` ·
`generated/learning-ecosystem-african-concept.webp`

Untracked and committable, but referenced by nothing and not in the published
list — they are derived but unused. Candidates for the §12 resources pass or for
deletion. Not a build dependency today.

### 3.6 `UNPUBLISHED_IDENTITY` — 4 files

`brand/zylforge-logo-full-dark.svg` · `-full-light.svg` · `-monochrome.svg` ·
`brand/zylforge-mark-compact.svg`

Tracked, reviewed, and deliberately no longer copied into the build — the
favicon is now the owner-supplied mark. `prerender.mjs` states this explicitly.
`check-media.mjs` still validates all four for passivity and accessibility, so
they are not dead weight. Retained as reviewed source.

### 3.7 `REGENERABLE` — 0 files

No file is currently classed `REGENERABLE`. The class is defined here because
the earlier draft of the `.gitignore` comment asserted it for the
`generated/*.png` sources; on inspection that claim was **false** (model output
is not deterministically reproducible), so it was corrected to `SOURCE_ASSET`
rather than kept for tidiness.

---

## 4. The Git policy

`.gitignore` (root) and `apps/web/.gitignore` between them decide this. The
rules that can reach `public/media` are an explicit, reviewed, closed set:

| Rule | File | Effect |
| --- | --- | --- |
| `*.png` | root | blanket; aimed at root audit screenshots, matches at any depth |
| `!apps/web/public/media/brand/*.png` | root | re-includes the identity PNGs |
| `!apps/web/public/media/editorial/*.png` | root | re-includes the concept PNGs |
| `!apps/web/public/media/social/*.png` | root | re-includes the OpenGraph card |
| `apps/web/public/media/**/*.jpeg` | root | excludes review JPEGs |
| `apps/web/public/media/**/*.jpg` | root | excludes review JPEGs |
| `public/media/video/source` | `apps/web` | excludes the 60 MB video master |

`social/*.png` was **missing** until 2026-09-28. `og-image.png` is published and
ships in every page head; it survived only because it was committed before the
blanket rule existed, and gitignore does not apply to already-tracked files. The
rebuilt gate found it on its first run. This is the same accident that had
preserved `editorial/`, and it is the reason the negations are now explicit
rather than incidental.

---

## 5. What the gate asserts

`apps/web/scripts/check-media.mjs`, run by `npm run check:media`. Four
assertions, all of them against the published set:

- **A — published exist.** Every path in `prerender.mjs`'s `published` list
  resolves on disk. A miss here is a build failure waiting to happen.
- **B — references resolve.** Every `/media/…` path captured from
  `src/**/*.{ts,tsx}` and `index.html` exists on disk.
- **C — references ship.** Every captured reference appears in the published
  list. This is the *404 in production* check: an asset the application renders
  but the build never copies.
- **D — published are not ignored.** The in-process rule evaluation finds no
  published asset ignored by either `.gitignore`.

Plus a completeness guard: every rule in either `.gitignore` that can reach
`public/media` must be in the reviewed set, and every reviewed rule must still
be present. A new blanket rule cannot be added without failing the gate.

The count parsed from `prerender.mjs` is itself asserted (`> 40`), so a broken
parse cannot make A–D vacuous.

### Why the check is not a `git check-ignore` call

The first version shelled out to git and swallowed a non-zero exit into an empty
string. Node cannot create a child process in the agent sandbox
(`spawnSync git EBUSY`), so the helper returned `""` for *every* invocation, the
ignored set was always empty, and the assertion reported *"none is git-ignored"*
**without ever having asked**. Appending a rule that ignored a published asset
changed nothing — a vacuous pass. The ignore decision is therefore computed
in-process from the rule text; git is used only as a confirmation, and reports
`NOT RUN` rather than folding into a `PASS` when it cannot execute.

### Mutation proofs (2026-09-28)

Per §11, each new assertion was broken and confirmed to fail, then restored.

| # | Mutation | Result |
| --- | --- | --- |
| 1 | Append `apps/web/public/media/hero/engineering-pair-review.webp` to `.gitignore` | **FAIL** — `../../.gitignore:153 adds an ignore rule that can reach published media but is not in the reviewed set` |
| 2 | Add `apps/web/public/media/**/*.webp` to `.gitignore` **and** to `MEDIA_RULES` | **FAIL** — `published media is git-ignored…` listing 31 published assets |
| 3 | Delete `!apps/web/public/media/brand/*.png` | **FAIL** — `../../.gitignore no longer contains the reviewed rule` |
| — | Restore, re-run | **PASS** |

Proof 2 is the one that matters: it shows the ignore evaluator itself bites, not
merely the completeness guard. Proof 1 is the original mutation that exposed the
vacuous pass — it previously succeeded.

---

## 6. Scope and limitations

- The rule evaluator covers the rules that can reach `public/media`, kept closed
  by the completeness guard. It is **not** a general gitignore implementation:
  nested `.gitignore` files other than `apps/web/.gitignore` are not scanned, and
  precedence between two files is modelled as "deeper wins outright", which holds
  for the rules in play but is not git's full algorithm.
- References built by string concatenation are not captured by assertion C.
  `media-manifest.ts` does this for its non-published `evidence/` sources, which
  is why those are absent from the captured set. A concatenated reference to a
  *published* asset would be missed.
- The gate cannot verify that an asset's *content* is correct, only that it is
  present, shipped and committable. Content review is
  `docs/media/MEDIA_GENERATION_BRIEFS.md` and the page matrix.

---

## 7. What was deliberately not done

- **Nothing was committed or pushed.** `git add` was not run for the 47
  untracked published assets, because §18 of the brief forbids committing in this
  pass.
- **No temporary or generated junk was added to version control.** The 32
  ignored files stay ignored.
- **No asset was deleted.** `ORPHAN`, `REVIEW_ONLY` and `RUNTIME_EVIDENCE`
  entries are recorded, not removed — deletion needs the owner.

---

## 8. Owner decisions required

1. **Authorise `git add` for the 47 untracked published assets.** Until this
   happens, a fresh clone builds a site with no imagery. This is the single
   highest-value item in this document.
2. **The four `evidence/` PNGs.** Register with provenance, relocate to a tracked
   evidence directory, or delete. Two are byte-identical, and two names match
   unrelated products.
3. **The two `ORPHAN` webp derivatives.** Adopt in the resources pass, or delete.
4. **Whether to promote assertion D's `WARN` list to a hard failure.** It is
   currently a warning only because committing was out of scope; once the 47 are
   committed, a future untracked published asset should fail the gate.

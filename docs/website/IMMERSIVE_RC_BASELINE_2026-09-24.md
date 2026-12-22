# Immersive RC — baseline capture, 2026-09-24

**Task:** build the immersive ZylForge website release candidate.
**Primary worktree:** `C:/Projects/zylforge-web-build`
**Captured:** 2026-09-24, before any edit in this task.

This document records the exact found state so the work in this task can be
separated from everything that was already present.

---

## 1. Repository identity

| Item | Value |
|---|---|
| Worktree | `C:/Projects/zylforge-web-build` |
| Branch | `feat/zylforge-web-v1` |
| HEAD | `0c73642141054146d5c79a8d690229f28f3a5092` |
| HEAD subject | *Document complete ZylForge website requirements and page plan* |
| Remote | `origin` → `https://github.com/zylvex-tech/zylforge-mr.git` (fetch and push) |
| Upstream | **none configured** for `feat/zylforge-web-v1` |
| Staged changes | **0** |

`git worktree list`:

```
C:/Projects/zylforge-mr        49c5abe [main]
C:/Projects/zylforge-web-build 0c73642 [feat/zylforge-web-v1]
```

`git log -5 --oneline`:

```
0c73642 Document complete ZylForge website requirements and page plan
73856e2 Complete first-pass ZylForge Engineering page
79ce4d0 Build Job Pack brief form and verify responsive draft flow
b60deae Add Services overview and classified planning artwork
292fec8 Expand Learn sequence and place reviewed concept artwork
```

## 2. Unstaged tracked files — 26

`git diff --stat`: **26 files changed, 1135 insertions(+), 482 deletions(-)**

| File | Δ |
|---|---|
| `.gitignore` | +11 |
| `apps/web/package.json` | +3 / −1 |
| `apps/web/scripts/prerender.mjs` | +67 / −… |
| `apps/web/scripts/verify-browser.cjs` | +3 / −1 |
| `apps/web/src/components/HoloStage.module.css` | +12 / −… |
| `apps/web/src/components/HoloStage.tsx` | +135 / −… |
| `apps/web/src/components/Logo.tsx` | +64 / −… |
| `apps/web/src/components/gallery-data.ts` | +515 / −… |
| `apps/web/src/components/icons.tsx` | +71 / −… |
| `apps/web/src/content/media-manifest.ts` | +43 / −… |
| `apps/web/src/content/rc2Pages.ts` | +192 / −… |
| `apps/web/src/site/Discovery.tsx` | +121 / −… |
| `apps/web/src/site/Home.tsx` | +21 / −… |
| `apps/web/src/site/HomeRC2.tsx` | +47 / −… |
| `apps/web/src/site/Media.tsx` | +132 / −… |
| `apps/web/src/styles/site.css` | +56 |
| `apps/web/vite.config.ts` | +4 / −… |
| `docs/website/ZYLFORGE_RC2_MEDIA_SHOT_LIST.md` | +30 |
| `docs/website/evidence/media-manifest.json` | +30 / −… |
| `docs/website/evidence/website-browser-checks.json` | +12 / −… |
| `docs/website/evidence/website-home-1440.png` | binary |
| `docs/website/evidence/website-home-390.png` | binary |
| `docs/website/evidence/website-job-pack-draft.png` | binary |
| `docs/website/evidence/website-light-1440.png` | binary |
| `docs/website/evidence/website-quote-draft.png` | binary |
| `docs/website/rc2/GENERATED_MEDIA_PROVENANCE.md` | +48 |

## 3. Untracked files — 21

```
.workbuddy-ai/                                            (agent workspace — must stay untracked)
apps/web/public/media/engineering/                        11 imported WebP
apps/web/public/media/hero/
apps/web/public/media/learn/
apps/web/public/media/services/
apps/web/scripts/clean-dist.mjs                           build reproducibility
apps/web/scripts/import-media.mjs                         media pipeline
apps/web/scripts/serve-dist.mjs                           static preview server
apps/web/scripts/shoot-media-pages.cjs                    screenshot tool
docs/website/RC2_HANDOVER_AUDIT.md                         audit deliverable
docs/website/RC2_HANDOVER_MEDIA_MANIFEST.json              audit deliverable
docs/website/RC2_HANDOVER_MEDIA_MANIFEST.md                audit deliverable
docs/website/RC2_HANDOVER_ROUTE_LEDGER.md                  audit deliverable
docs/website/RC2_REAL_MEDIA_CAPTURE_SHOT_LIST.md           audit deliverable
pnpm-lock.yaml
```

## 4. Attribution

Every one of the 26 modified and 21 untracked paths belongs to the **website
build**. No unrelated file is present. No conflict markers exist. No concurrent
work from another agent is visible in this worktree.

The untracked set falls into three groups:

1. **Website implementation** — `public/media/*` WebP assets and the four
   `apps/web/scripts/*` helpers. Attributable to the website build.
2. **Audit deliverables** — the five `docs/website/RC2_*` documents, produced by
   the read-only RC2 handover audit and its reconciliation.
3. **Excluded** — `.workbuddy-ai/` is the agent workspace and must never be
   committed.

## 5. Reference repositories — read only

| Repository | Role |
|---|---|
| `C:/Projects/zylforge-mr` | Rust kernel, desktop, Android, iOS; the parent worktree (`main`) |
| `C:/Projects/zylcode` | ZylCode product direction |
| `C:/Projects/zylvex-website` | Zylvex visual language reference |
| `C:/Projects/zylforge-media-staging` | Media package (Codex-owned) |

None of the three reference repositories will be modified. Media is read from
the staging package and copied; the staging package itself is not written to.

## 6. Media package state at capture

`zylforge-media-staging` was re-read immediately before this document was
written. `docs/VALIDATION_RESULTS.json` records `"website_integrated": false` —
nothing from the motion package has reached the website yet.

Seven motion families exist as owner-supplied generated media. Web derivatives
(720p WebM + MP4, audio stripped) exist for all seven under
`assets/motion/owner-supplied/review/derivatives/`; seven WebP posters exist
under `.../review/poster-webp/`.

| Family | Derivative stem | Intake verdict | Seam verdict | Placement |
|---|---|---|---|---|
| Global engineering dark | `01-global-engineering-dark-720p` | `OWNER_MEDIA_APPROVED_FOR_LOCAL_RC` | `SEAMLESS` | Ambient background |
| Global engineering light | `07-global-engineering-light-720p` | `OWNER_MEDIA_APPROVED_FOR_LOCAL_RC` | `SEAMLESS` | Ambient background |
| Fabrication Job Pack | `02-fabrication-job-pack-720p` | `OWNER_MEDIA_INLINE_ONLY` | `ACCEPTABLE_WITH_CROSSFADE` | Inline editorial |
| CAD to physical | `03-cad-to-physical-720p` | `OWNER_MEDIA_INLINE_ONLY` | `NOT_LOOPABLE` | Inline concept |
| ZylCode evidence flow | `04-zylcode-evidence-flow-720p` | `OWNER_MEDIA_GALLERY_ONLY` | `NOT_LOOPABLE` | Gallery only |
| Learn engineering | `05-learn-engineering-720p` | `OWNER_MEDIA_INLINE_ONLY` | `NOT_LOOPABLE` | Inline editorial |
| AERI opportunity | `06-aeri-opportunity-720p` | `OWNER_MEDIA_INLINE_ONLY` | `NOT_LOOPABLE` | Inline editorial |

**Production eligibility is `False` for every one.** `docs/OWNER_MOTION_REVIEW_DECISION.md`
records that the owner's decision form was returned **without a selected
decision for any family**, so all seven remain `PENDING`. Generator, model,
licence tier and commercial-use rights are all `PENDING OWNER INPUT`, which
leaves the rights position **unresolved**.

Consequence for this task: the media may be used **only in the private local
release candidate**, and must not be treated as production-approved.

## 7. Two conflicts found during Phase 1 reading

Both are recorded here rather than silently resolved.

### 7.1 Alloy and Field theme atmosphere

The task brief's *initial source mapping* places **Alloy** and **Field** on the
**light** atmosphere. Three independent authorities disagree:

| Source | Alloy | Field |
|---|---|---|
| `apps/web/src/styles/themes.css` | `color-scheme: dark`, canvas `#2e3238` | `color-scheme: dark`, canvas `#2d2820` |
| `apps/web/src/theme/themeRegistry.ts` | `colorScheme: "dark"` | `colorScheme: "dark"` |
| `zylforge-media-staging/docs/EIGHT_THEME_COMPATIBILITY.md` | Dark atmosphere | Dark atmosphere |

Both themes have a dark canvas with light ink, so they are dark themes. Placing
the light atmosphere (warm white paper, pale aluminium) on a `#2e3238` canvas
would both contradict the runtime token and produce a low-quality surface.

**Resolution taken:** map by the authoritative `colorScheme` property — seven
dark, one light (`precision`). The mapping is data-driven from
`THEME_REGISTRY`, so switching Alloy or Field to the light atmosphere is a
one-line change if the owner confirms that is intended. **This needs owner
confirmation.**

### 7.2 Ambient opacity range

The brief specifies dark ≈ 0.28–0.42 and light ≈ 0.16–0.30 effective
visibility. `IMMERSIVE_MOTION_SYSTEM.md` proposes dark 0.16–0.22 and light
0.08–0.12; `OWNER_MEDIA_PLACEMENT_MAP.md` proposes dark 0.20–0.30 and light
0.15–0.25. The brief states the exact values must be settled by contrast tests.

**Resolution taken:** implement the brief's range, then measure contrast per
theme and reduce any value that fails the 4.5:1 body-text target. Report the
final measured values. See `IMMERSIVE_THEME_VALIDATION.md`.

## 8. Expected file changes in this task

**New source modules**

- `apps/web/src/site/AmbientBackground.tsx` + `.module.css` — the single
  site-level environmental layer.
- `apps/web/src/content/motion-manifest.ts` — motion registry with source IDs,
  hashes, verdicts, placements and captions.
- `apps/web/src/site/InlineMotion.tsx` + `.module.css` — the inline video
  component with a single-player coordinator.
- `apps/web/src/content/docs-navigation.ts` — documentation hierarchy.
- `apps/web/src/site/DocsExperience.tsx` + `.module.css` — documentation shell.
- `apps/web/src/site/JobPackBuilder.tsx` + `.module.css` — the commercial
  Job Pack flow.
- `apps/web/src/site/FaqContent.tsx` — expanded FAQ data.
- `apps/web/src/site/MapSection.tsx` — privacy-respecting location map.
- `apps/web/src/theme/motionPolicy.ts` — theme → atmosphere mapping.

**Modified**

- `apps/web/src/App.tsx` — mount `AmbientBackground`, route new experiences.
- `apps/web/src/site/Layout.tsx` — navigation restructure, reduced-motion
  control.
- `apps/web/src/site/HomeRC2.tsx` — the immersive homepage.
- `apps/web/src/styles/site.css` — translucent panel system, motion overlays.
- `apps/web/src/content/media-manifest.ts` — motion entries.
- `apps/web/src/site/Media.tsx`, `Discovery.tsx` — gallery motion tab.
- `apps/web/scripts/verify-*.mjs`, `prerender.mjs` — new verification.
- `.gitignore` — exclude raw media and seam previews.

**New assets (derivatives only)**

- `apps/web/public/media/motion/{dark,light}/*.webm|.mp4|.webp`
- `apps/web/public/media/motion/inline/*.webm|.mp4|.webp`

**Never committed:** `-seam-preview.mp4`, anything under
`assets/motion/owner-supplied/raw/`, contact sheets, extracted frames, JPEG
posters, `.workbuddy-ai/`, `pnpm-lock.yaml` unless deliberately tracked.

## 9. Prohibited actions — acknowledged

No deploy. No DNS, Cloudflare, cPanel, email or hosting change. No merge to
`main`. No push. No reset, clean, restore or discard of existing work. No
modification of the three reference repositories or the media staging package.
No change to the Public Claim Matrix to match new copy.

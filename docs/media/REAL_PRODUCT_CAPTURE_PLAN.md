# Real product capture plan

**Status:** `BLOCKED` — no capture in this document exists. Nothing here may be
satisfied by a generated image.
**Owner input required:** yes — the captures themselves, and the approval of each.
**Created:** 2026-09-28.
**Routes affected:** `/products/zylforge-engineering/`, `/products/zylcode/`,
`/learn/`, `/evidence/`, `/`, and the `/services/` family.

---

## 1. Why this is blocked and not merely pending

The website currently has no image of ZylForge or ZylCode actually running.
Everything on the product and gallery surfaces is either an **editorial
concept** (clearly governed as such by the caption and provenance system) or
**stock/derived photography**. That is a deliberate and honest state.

It becomes dishonest the moment a concept image is read as a product screenshot.
So the rule for this plan is absolute:

> A generated, rendered, mocked, composited or otherwise synthesised image may
> **never** be used to satisfy a row in this document. If a capture does not
> exist, the slot stays empty and the page says so.

This is §1(E) of the 2026-09-28 brief, and it is the same rule the media
manifest already applies: `evidenceStatus: UNVERIFIED` with
`claimSupported: None` for the four registered `evidence/` PNGs.

---

## 2. What each capture must prove

A capture is only useful if it supports a *specific* claim. The claim
vocabulary is the owner's, from `docs/website/PUBLIC_CLAIM_MATRIX.md`:
`AVAILABLE_SERVICE | VERIFIED_DEVELOPMENT | BETA | PREVIEW | PLANNED | RESEARCH |
RETIRED | UNVERIFIED`.

No capture in this plan can promote a claim to `VERIFIED_DEVELOPMENT` on its
own. A screenshot proves that a screen rendered in a session; it does not prove
a kernel operation, an analysis result or a file-format guarantee. Each row
below therefore names the claim it *supports* and the claim it must **not** be
extended to.

---

## 3. ZylForge captures

All ZylForge captures are of the installed desktop application, on a machine the
owner controls, from a **release or build the owner is willing to name**.

| # | File | Route | Required state | Window |
|---|---|---|---|---|
| ZF-01 | `real-product/zylforge-workspace.png` | `/products/zylforge-engineering/` | Main CAD workspace, one part open, viewport framed so the feature tree and the model are both visible. No dialog open. | 1600×1000 |
| ZF-02 | `real-product/zylforge-constrained-sketch.png` | `/products/zylforge-engineering/` | A sketch with at least two visible dimensional constraints and at least one geometric constraint, fully constrained if the status indicator says so — capture the indicator. | 1600×1000 |
| ZF-03 | `real-product/zylforge-extrusion.png` | `/products/zylforge-engineering/` | A real extrusion, after the operation has completed, with the feature visible in the history tree and the resulting solid shaded in the viewport. | 1600×1000 |
| ZF-04 | `real-product/zylforge-workplane.png` | `/products/zylforge-engineering/` | A workplane placed and visible, with its definition/offset readable. | 1600×1000 |
| ZF-05 | `real-product/zylforge-feature-tree.png` | `/products/zylforge-engineering/`, `/docs/engineering/` | The feature/history tree alone, expanded, showing a real sequence — no placeholder names like `Feature1` unless that is genuinely what the build produces. | 900×1000 |
| ZF-06 | `real-product/zylforge-ai-engineer.png` | `/products/zylforge-engineering/`, `/ai/` if present | The AI Engineer surface with a real exchange visible. **Redact the prompt and the response** unless the owner approves them verbatim — see §5. | 1600×1000 |
| ZF-07 | `real-product/zylforge-learn.png` | `/learn/`, `/products/zylforge-learn/` | The Learn surface inside the application, on a real lesson. No account data visible. | 1600×1000 |
| ZF-08 | `real-product/zylforge-runtime-evidence.png` | `/evidence/`, `/trust/` | The About/version surface: version string, build identifier, commit hash or equivalent. This is the **runtime evidence** capture — the one that lets the site name a build. | 900×700 |

For every ZF capture, also record, in the manifest `version` field and in the
accompanying note:

- the exact application version and build identifier,
- the commit the build was made from, if the About surface exposes one,
- the operating system and version,
- the date and time of capture.

Without those five facts a capture is a picture, not evidence, and it may not be
referenced from `/evidence/`.

---

## 4. ZylCode captures

| # | File | Route | Required state | Window |
|---|---|---|---|---|
| ZC-01 | `real-product/zylcode-workspace.png` | `/products/zylcode/` | The main workspace, one project open, with the project-understanding or overview surface visible. | 1600×1000 |
| ZC-02 | `real-product/zylcode-verification.png` | `/products/zylcode/` | A verification or evidence view showing a real check result. If the run failed, capture it failed — a failing capture is honest and a fabricated passing one is not. | 1600×1000 |
| ZC-03 | `real-product/zylcode-runtime-evidence.png` | `/products/zylcode/`, `/evidence/` | Version/build surface, same five facts as ZF-08. | 900×700 |

ZylCode's claim status is `PLANNED` (CLM-011), and the owner has reported failing
cross-platform CI. A capture from a local development build is therefore
**`PREVIEW`-grade at best**, and must be captioned as a development build, not a
release. If ZC-01–ZC-03 cannot be produced from a build the owner will name, they
stay empty and `/products/zylcode/` keeps its current wording.

---

## 5. Sensitive data exclusions

Mandatory for every capture. A capture that cannot satisfy these is not used.

- **No customer or client material of any kind.** No customer part, no customer
  name, no issued Job Pack, no project title that identifies a third party.
- **No personal data.** No account names, avatars, email addresses, file paths
  containing a real person's name, or notification content.
- **No credentials, tokens or keys** — including in a terminal pane, a log line
  or an error dialog.
- **No licence keys or serial numbers.**
- **No unreleased commercial information**: pricing, quotes, margins, supplier
  names, or correspondence.
- **No desktop content outside the application window.** Crop to the window;
  do not capture the whole screen. A second monitor, a browser tab or a chat
  window in frame is a leak.
- **Redaction is preferred over cropping** only where cropping would destroy the
  point of the capture. Redactions must be **opaque and irreversible**, and the
  fact that a region was redacted must be stated in the caption.

Before a capture is referenced, the owner confirms in writing that it contains
none of the above. This is a manual gate; no script can check it.

---

## 6. Caption and provenance requirements

Every referenced capture needs, before it is referenced:

1. A record in `apps/web/src/content/media-manifest.ts` with
   `evidenceStatus: VERIFIED_CAPTURE` (a new status — the current four
   `evidence/` PNGs are `UNVERIFIED` and stay that way),
   `claimSupported` naming the claim ID from `PUBLIC_CLAIM_MATRIX.md`, and
   `source` as a bare repo path.
2. A visible caption on the page stating: what it is, which build it came from,
   and that it is a capture rather than a render.
3. A row in `docs/media/MEDIA_PAGE_MATRIX.md` so the placement is auditable.

**Captions must not overreach.** Permitted:

> ZylForge desktop, build `<id>` (`<commit>`), `<date>`. Captured from the
> installed application on `<os>`. This shows the application running; it is not
> a validation of any analysis result.

Not permitted: "ZylForge CAD, production-ready", "validated FEA result", any
turnaround, accuracy or certification claim.

---

## 7. Destination and intake

- Directory: `apps/web/public/media/real-product/` — **exists as a convention,
  is not currently referenced by anything.**
- Captures are **not published** until they have a manifest record and an
  approved caption. `prerender.mjs`'s `published` list is the switch.
- `check-media.mjs` will then require each one to be present, referenced and
  committable — so a capture added to `published` without being committed fails
  the build, not the visitor.
- Retain the unedited original outside the repository. Only the reviewed,
  cropped derivative enters `public/media/real-product/`.

---

## 8. Approval

| Capture | Approval required from | Blocks |
|---|---|---|
| ZF-01 – ZF-05 | Engineering owner (that the build is one they will name) | `/products/zylforge-engineering/` imagery |
| ZF-06 | Engineering owner **and** privacy review of the exchange | AI surface imagery |
| ZF-07 | Education owner | `/learn/` product imagery |
| ZF-08 | Engineering owner | `/evidence/` naming a build |
| ZC-01 – ZC-03 | ZylCode owner | `/products/zylcode/` imagery |
| All | Owner confirms §5 in writing | any publication |

---

## 9. Current state

Nothing in this plan has been captured. Every row is `BLOCKED`.

The four files in `apps/web/public/media/evidence/` are **not** captures under
this plan: their provenance is unverified, two names match unrelated products,
and two are byte-identical to each other. They must not be promoted to satisfy
any row above. See `docs/media/MEDIA_REPRODUCIBILITY_POLICY.md` §3.4.

Until captures exist, the affected pages keep concept imagery with explicit
editorial captions, or no imagery at all. **That is the correct state, not a
gap to be filled.**

# ZylForge — Media Recommendations & Full Generation Prompts (2026-09-22)

> Companion to `docs/media-prompts.md` (older, partial), `apps/web/public/media/manifest.json`
> (canonical acquisition manifest), and `media/GOVERNANCE.md` + `media/README.md`
> (storage governance). This document does **not** supersede any of them; it fills the gaps
> with complete, self-contained generation prompts and exact filenames.

---

## 0. Rules that apply to every item in this document

1. **AI-generated media is NEVER runtime evidence.** Evidence = captures from the actual
   running app (`media/REAL_PRODUCT/`, `.evidence/`, `.verified-install/`). The manifest says
   this explicitly and this doc repeats it because it is the one rule that gets broken most.
2. **Capture-only vs Generatable.** Every item below is tagged:
   - 🎨 **GENERATE** — safe to produce with an image/video model using the prompt provided.
   - 📷 **CAPTURE** — must be a real screenshot/recording of the running product; a prompt is
     NOT provided on purpose (generating these would be dishonest media). Capture brief given
     instead. Most are unlocked only after **Priority Group G2** (core journey verified).
   - ✅ **EXISTING** — already in repo; do not regenerate.
3. **Films rule (from manifest):** no text, no logos, no fake UI, no fabricated FEA results, no
   fake compliance/certification marks, no fake customer names, no fake GitHub branding, no fake
   account/store screens. Leave negative space where real captures/logos get composited later.
4. **Colour reference used in prompts** = the runtime Forge theme as it exists in code
   (`apps/web/src/styles/themes.css`): near-black graphite canvas `#09090b`, panel `#18181b`,
   ink `#fafafa`, muted `#a1a1aa`, action/accent teal-cyan `#00d4c8`. Described in prompts as
   "graphite/black industrial environment with teal-cyan accent light" — consistent with
   `docs/brand/BRAND.md`'s "Aurora teal/cyan identity in a black/graphite industrial
   technology environment" without asserting unapproved exact brand values.
5. **Diagram text warning:** image models render long labels unreliably. Diagram prompts below
   include the exact label text to use. Prefer models with strong text rendering (Ideogram,
   Recraft, GPT-image class), then verify every label pixel-perfect; for production, redraw as
   SVG over the generated base if any glyph is wrong.

### Status legend (media)

| Tag | Meaning |
|---|---|
| 🎨 GENERATE | Use the prompt as written |
| 📷 CAPTURE | Real runtime capture only; prompt deliberately omitted |
| ✅ EXISTING | Already present; do not regenerate |
| ⛔ BLOCKED | Capture depends on a feature that does not exist yet (see G8) |

### Delivery waves

- **Wave A (can start NOW, no code dependency):** all films, animations, diagrams, concepts,
  Learn lesson art, badge icons, deck/social art.
- **Wave B (after G2 core journey verified):** all product screenshots, help screenshots,
  modelling demo GIFs, REAL_PRODUCT captures, validation captures.
- **Wave C (after G8 host decisions):** education & institution screenshots (features are
  scaffold today — capturing them would capture mocks).

---

## 1. Videos & Films (🎨 GENERATE — Wave A)

All paths are relative to `apps/web/public/media/`. Durations/specs are the manifest's own
`spec` values — match them exactly, then set manifest `status` from `PLACEHOLDER` to
`DELIVERED` with provenance (tool + model + date) when shipped.

### 1.1 Homepage Hero Film — `film-hero`

- **Files:**
  - `films/hero/hero.mp4` (H.264)
  - `films/hero/hero.webm` (VP9)
  - `films/hero/hero-poster.jpg` (first clean frame or dedicated still)
- **Spec:** 12-second seamless loop, 16:9, 4K (3840×2160), 24 or 30 fps.
- **Prompt:**

  > Cinematic 12-second seamless loop, 16:9, 4K. A continuous camera dolly glides left-to-right
  > through a dark graphite industrial void lit only by teal-cyan (#00d4c8) edge light. As the
  > camera moves, the same engineering object evolves in place through four stages: glowing 2D
  > sketch lines snap into a translucent wireframe, the wireframe solidifies into a machined
  > dark-metal part, fine toolpath lines sweep across its surface leaving faint cyan trails,
  > then a soft stress-field gradient washes over the part and settles back to sketch lines to
  > close the loop. Volumetric haze, shallow depth of field, subtle machined-metal micro
  > texture, sparks minimal and sparse. Palette strictly near-black (#09090b), charcoal panel
  > grey (#18181b), white highlights (#fafafa), single teal-cyan accent. Negative space kept
  > clear on the LEFT HALF for headline and call-to-action overlay. Calm, precise, engineering
  > confidence — not flashy sci-fi. Loop must join invisibly (last frame = first frame).
  >
  > NEGATIVE: no text, no letters, no numbers, no logos, no UI screens, no humans, no fake
  > dashboard, no readable measurements, no rainbow colours, no purple/violet glow, no
  > liquid-metal morphing, no lens dirt.

- **Manifest notes honoured:** "No text, no logos, no fake UI in footage. SVG logo overlaid at
  edit. Leave negative space left for headline/CTA."

### 1.2 Engineering Product Film — `film-engineering`

- **Files:** `films/engineering/engineering.mp4`, `films/engineering/engineering-poster.jpg`
- **Spec:** 15 seconds, 16:9, 4K.
- **Prompt:**

  > Cinematic 15-second product film, 16:9, 4K, dark graphite studio environment with teal-cyan
  > accent lighting. One unbroken slow orbit around a single machined mounting bracket resting
  > on a matte black surface. Six connected workflow stages flow across the shot as light
  > overlays on the same part, in order: (1) faint requirement-sheet glyphs as abstract blank
  > ruled sheets floating, dissolving into (2) glowing sketch outlines hugging the part, (3) a
  > translucent simulation veil with soft cyan-to-amber gradient passing over the part and
  > settling calm, (4) fine CAM toolpath lines threading across the top face, (5) a brief
  > spark-and-chip machining moment with a worker's gloved hand out of focus in background
  > bokeh, (6) the finished part seated with a subtle cyan verification glow outlining its
  > silhouette. Photoreal metal: anodised dark aluminium with fine brushed grain. Palette
  > near-black #09090b, charcoal #18181b, white #fafafa, teal-cyan #00d4c8 accent only.
  > Composition keeps the upper-right quarter clean for compositing real interface captures
  > later.
  >
  > NEGATIVE: no text, no numbers, no logos, no readable screen content, no FEA numbers, no
  > certification marks, no people's faces, no company names, no violet light, no blueprints
  > with legible writing.

- **Manifest notes honoured:** "No readable generated text, no fake compliance logos, no
  fabricated FEA results. Leave room for genuine interface captures."

### 1.3 ZylCode Product Film — `film-zylcode`

- **Files:** `films/zylcode/zylcode.mp4`, `films/zylcode/zylcode-poster.jpg`
- **Spec:** 12 seconds, 16:9, 4K, dark graphite with teal/cyan/blue accents.
- **Prompt:**

  > Cinematic 12-second software product film, 16:9, 4K, near-black graphite background
  > (#09090b). A three-dimensional dependency graph of small glowing nodes assembles itself in
  > mid-air: cyan (#00d4c8) and electric blue connection lines draw between charcoal node
  > cubes, the graph rotating slowly as clusters bind together. Ribbons of abstract code-like
  > marks — deliberately non-readable glyph texture, not real characters — flow along the
  > connections like data. Camera pushes gently through the graph toward a central node that
  > brightens and emits a soft verification pulse, after which the graph settles into a stable,
  > organised layout. Matte black depth fog, thin white (#fafafa) edge highlights, restrained
  > bloom. Right third of frame kept visually quiet for compositing real screenshots.
  >
  > NEGATIVE: no readable text, no real programming language syntax, no GitHub logos or marks,
  > no terminal windows, no success checkmarks with words, no faces, no violet, no glitch
  > effects, no matrix rain.

- **Manifest notes honoured:** "No fake GitHub branding, no readable fabricated code, no fake
  success screens. Reserve area for genuine screenshots."

### 1.4 ZylForge Learn Mobile Film — `film-learn`

- **Files:** `films/learn/learn.mp4`, `films/learn/learn-poster.jpg`
- **Spec:** 15 seconds, 16:9, 4K, inclusive audience, educational atmosphere.
- **Prompt:**

  > Cinematic 15-second education product film, 16:9, 4K. Warm-cool balanced scene: a diverse
  > group of young adult learners (mixed ethnicities including West African, mixed genders,
  > one learner wearing hearing aids) in a bright modern study space, seen over the shoulder so
  > no faces are fully visible. On each learner's device screen — screens intentionally blank
  > dark glass — a small teal-cyan wireframe part floats up and morphs: 2D sketch rectifies
  > into a 3D bracket, rotates, settles. Cut-free single shot with slow push-in; between
  > learners the floating wireframe hands off screen-to-screen as the camera passes. Late
  > afternoon window light, graphite furniture, teal-cyan #00d4c8 accent from the wireframes,
  > white highlights, calm and hopeful educational mood. Keep centre-frame device screens clean
  > dark rectangles for compositing real UI later.
  >
  > NEGATIVE: no text, no readable interface, no app-store badges, no account screens, no
  > login forms, no logos, no faces in sharp focus, no classroom clichés (pointing teacher,
  > raised hands), no violet tint.

- **Manifest notes honoured:** "No fake app store badges, no generated interface text, no false
  account screens. Leave device screens clean for compositing."

### 1.5 Fabrication Job Pack Service Film — `film-fabrication`

- **Files:** `films/fabrication/fabrication.mp4`, `films/fabrication/fabrication-poster.jpg`
- **Spec:** 15 seconds, 16:9, 4K, realistic Nigerian fabrication workshop.
- **Prompt:**

  > Cinematic 15-second documentary-style film, 16:9, 4K, realistic Nigerian fabrication
  > workshop: corrugated roof, daylight shafts through high windows, dust motes, organised steel
  > stock racks. Two fabricators in full PPE — hard hats, hi-vis vests, safety glasses, gloves
  > — operate a CNC router and a press brake; one holds a tablet with a deliberately blank
  > dark screen. Intercut beats: cutting head tracing a part profile with fine sparks, gloved
  > hands deburring an edge, finished parts stacked with blank white job travellers (papers
  > visibly empty, no printing). Slow lateral dolly, handheld micro-stabilisation, photoreal
  > skin and fabric, natural warm daylight mixed with cool machine LEDs and a teal-cyan #00d4c8
  > machine status light. Composition reserves a clean lower-left region with blank paper/table
  > surface for compositing document details later.
  >
  > NEGATIVE: no text, no readable drawings, no printed forms, no company names, no
  > certification logos, no unsafe practices (no gloves near rotating exposed chuck, no loose
  > hair), no faces in close-up, no violet, no stock-photo staging.

- **Manifest notes honoured:** "Workers in PPE. No fake customer names, no fake certification,
  no unsafe practices. Allow blank document regions for compositing."

### 1.6 Nigeria to Global — `film-nigeria-global`

- **Files:** `films/nigeria-global/nigeria-global.mp4`,
  `films/nigeria-global/nigeria-global-poster.jpg`
- **Spec:** 10 seconds, 16:9, 4K, dark graphite world map with teal lines.
- **Prompt:**

  > Cinematic 10-second motion graphic, 16:9, 4K. A dark graphite globe in orthographic view
  > centred slightly below centre, rendered as matte charcoal (#18181b) landmasses with subtle
  > topographic relief on a near-black (#09090b) field of faint latitude dots. GEOGRAPHICALLY
  > ACCURATE coastlines. From southern West Africa — precisely where Nigeria sits — three thin
  > teal-cyan (#00d4c8) great-circle arcs launch sequentially and land on geographically
  > correct regions: North America, Western Europe, East Asia; each landing point blooms a
  > small quiet pulse. Globe rotates eastward a few degrees during the shot. Crisp thin lines,
  > no glow overkill, generous empty space on the right for address/office text overlay and
  > logo lockup.
  >
  > NEGATIVE: no text, no country labels, no city names, no pins with words, no flags, no
  > fake office locations marked, no flight paths with airplane icons, no violet, no nebula
  > background, no political borders highlighted.

- **Manifest notes honoured:** "Geographically accurate. No fake office locations. Leave clean
  space for address text and SVG logo."

### 1.7 Animated Logo Ident — `film-logo-ident`

- **Files:** `films/logo-ident/ident-16x9.mp4`, `films/logo-ident/ident-square.mp4`,
  `films/logo-ident/ident-transparent.webm`
- **Spec:** 5 seconds; 16:9 + 1:1 + transparent-background variant.
- **⚠️ Hard constraint:** the ident must use the **exact official compact-Z SVG**
  (`apps/web/public/media/brand/zylforge-mark-compact.svg`). A generative model cannot
  reproduce exact logo geometry — recommended tool path: After Effects / Blender / Rive /
  SVG-based web animation using the real SVG file, exported to the three formats. The prompt
  below is the **motion-direction brief** for that work (or for an AI tool that can import an
  SVG as source layer):
- **Prompt (motion brief):**

  > 5-second logo ident on near-black (#09090b). The official compact-Z mark (exact vector
  > supplied as source SVG — do not redraw, deform, or reinterpret) is progressively
  > constructed by teal-cyan (#00d4c8) technical drawing lines: construction ticks and thin
  > guide strokes sweep in left to right, the Z's geometry traces itself along the guides, guide
  > lines fade, and the finished mark fills solid white (#fafafa) with a single soft light pass.
  > Hold the solid mark for the final second. Precision, machined calm — one subtle sound-design
  > hit at fill, nothing else. Square variant re-composes the same build centred; transparent
  > variant has no background plate at all.
  >
  > NEGATIVE: no particle explosion, no liquid morph, no 3D extrusion spin, no gradient fill on
  > the mark, no wordmark stretch, no bounce easing, no violet.

- **Manifest notes honoured:** "Use exact official ZylForge compact-Z SVG. No deformation, no
  particle explosion, no liquid morphing."

---

## 2. Animations (🎨 GENERATE / motion-design — Wave A)

Two families: (2A) in-app motion delivered as **Lottie JSON** specs (build in Jitter /
Bodymovin / Rive from the spec, not as raw AI video), and (2B) concept loops as MP4 for help
and marketing. Output root: `apps/desktop/public/media/anim/` for in-app,
`apps/web/public/media/anim/` for web-used loops. *(Creating the `public/` tree and wiring the
components to load these is a code change — Priority Group G5.)*

### 2A. In-app micro-motion (Lottie specs)

| # | Filename (under `apps/desktop/public/media/anim/`) | Motion spec (full brief) |
|---|---|---|
| A1 | `badge-unlock.json` | Badge medallion scales 0 → 1.15 → 1.0 with spring overshoot (≈450 ms); a 1.5 px teal-cyan `#00d4c8` ring expands from the badge edge to 130 % and fades; 6 small four-point sparkles blink out around the rim on a 60 ms stagger. Total 900 ms, loop: no. |
| A2 | `level-up.json` | Panel rises from below (300 ms ease-out), a wireframe cube above it rotates 90° on Y while a cyan sweep line crosses it, then a soft white flash at 10 % opacity for 80 ms. Total 1.2 s, loop: no. |
| A3 | `xp-pop.json` | Text-less token: a small teal-cyan coin/disc rises 40 px while fading 1 → 0 (800 ms), scale 1.0 → 1.3 → 0.9. Large-gain variant: gold `#f5c542` disc, two staggered. Loop: no. |
| A4 | `streak-flame.json` | Stylised single flame: 3 layered shapes flickering on a 700 ms cycle, orange `#f59e0b` core with teal-cyan `#00d4c8` inner ghost flame (brand-consistent inversion), 4 upward particle dots respawning. Loop: yes. |
| A5 | `gate-pass.json` | Verdict pill: outline draws around a rounded rect (400 ms), checkmark strokes in (250 ms), pill floods with 12 % teal-cyan tint (200 ms). For SATISFIED. Loop: no. |
| A6 | `gate-block.json` | Same timing as A5 but the stroke draws, then the pill does two 8 px horizontal shakes (300 ms) and floods with amber `#f59e0b` tint. For VIOLATED. Loop: no. |
| A7 | `gate-unknown.json` | Stroke draws (400 ms), then a question-mark strokes in and the pill breathes between 0.5 ↔ 1.0 alpha twice. Muted grey `#a1a1aa`. For UNKNOWN. Loop: no. |
| A8 | `loading-geometry.json` | Wireframe cube: 12 edges draw on in sequence (900 ms), hold 300 ms, dissolve (400 ms), repeat. Teal-cyan on near-black. Loop: yes. |
| A9 | `approval-flow.json` | Five dots left-to-right; a packet dot travels the connector, each passed node fills solid white then settles teal-cyan; blocked variant stops the packet and greys the line. 1.6 s. Loop: no. |
| A10 | `kernel-validate.json` | Thin horizontal scan line sweeps across a small part silhouette twice (1.4 s), leaving a faint cyan residue that dissipates. Loop: yes, slow. |

### 2B. Concept animation loops (🎥 full prompts)

#### B1 — `apps/web/public/media/anim/constraint-flow.mp4` (8 s, 16:9, 1080p)

> 8-second clean motion graphic, 16:9, 1920×1080, near-black #09090b background. Left: a
> rounded charcoal card labelled with abstract bound marks flows a packet rightward through
> three sequential gates rendered as tall rounded pylons. Pylon 1 fills teal-cyan #00d4c8 and
> emits a steady pulse (SATISFIED). Pylon 2 flashes amber #f59e0b and drops a short barrier
> (VIOLATED). Pylon 3 stays grey #a1a1aa and shows a slow breathing state (UNKNOWN). All three
> outputs continue into one decision node that nods into place. Thin 2 px connector lines,
> flat vector style, generous margins, minimal easing, no glow.
> NEGATIVE: no words, no letters, no numbers, no logos, no violet, no 3D, no shadows.

#### B2 — `apps/web/public/media/anim/decision-lifecycle.mp4` (10 s, 16:9, 1080p)

> 10-second state-machine motion graphic, 16:9, 1920×1080, near-black #09090b. Six charcoal
> rounded nodes arrange in a horizontal flow with one branch above and one below; a teal-cyan
> #00d4c8 token glides node-to-node on thin white #fafafa connectors, pausing 0.8 s at each.
> At the branch, the token splits a ghost copy upward (accepted path) while a rejected ghost
> fades grey downward. At the final node the token fills solid white and a single verification
> ring expands once. A guarded side-path is drawn dashed and never entered (the unknown guard).
> Flat vector, calm pacing, wide side margins for labels added later at edit.
> NEGATIVE: no text, no letters, no arrows with captions, no violet, no parallax, no particles.

#### B3 — `apps/web/public/media/anim/kernel-pipeline.mp4` (12 s, 16:9, 1080p)

> 12-second abstract pipeline animation, 16:9, 1920×1080, graphite void. From the left a
> featureless dark solid slides in on a thin rail; above it a measuring frame descends and a
> cyan scan sweeps across (measurement beat); the solid sheds translucent fact-shards that fly
> to a central hexagonal processor where they are normalised into identical small cyan tiles
> (unit-normalisation beat); the tiles line up against a constraint comb and three verdict
> glows ripple along the comb — teal-cyan, amber, grey (evaluation beat); surviving tiles flow
> into a shielded gate node that brightens once (gate beat). Continuous single camera, slight
> overhead angle, volumetric graphite haze, restrained bloom on cyan only.
> NEGATIVE: no text, no numbers, no UI panels, no logos, no violet, no laser effects.

#### B4 — `apps/desktop/public/media/anim/first-run-tour.mp4` (15 s, 16:9, 1080p)

> 15-second onboarding explainer, 16:9, 1920×1080, flat dark UI illustration style (NOT
> photoreal): a simplified graphite application window (no readable text, abstract grey bars
> standing in for labels) demonstrates three beats with a soft cyan spotlight: (1) import — a
> document glyph slides into the window and a wireframe part materialises in a central
> viewport; (2) decide — a side panel slides in showing three stacked verdict rows pulsing in
> sequence; (3) release — a certificate sheet slides up from the bottom with a single cyan
> seal ring. Pointer dot performs each beat with natural ease. Ends on a clean window idle.
> NEGATIVE: no readable text, no real menu names, no logos, no faces, no violet, no bounce.

---

## 3. Diagrams (🎨 GENERATE — Wave A)

All diagram outputs: PNG, 1920×1080 minimum, transparent-safe light-on-dark variant preferred
to match `#09090b` panels. **Exact labels are given — every word in the label list must render
character-perfect; verify after generation.**

### 3A. Website diagrams (manifest `diagrams/`)

| # | Filename (`apps/web/public/media/diagrams/`) | Manifest id |
|---|---|---|
| D1 | `local-first-architecture.png` | `diag-architecture` |
| D2 | `ai-governance-flow.png` | `diag-governance` |
| D3 | `engineering-workflow.png` | `diag-workflow` |
| D4 | `file-formats-matrix.png` | `diag-formats` |

**D1 prompt:**

> Technical architecture diagram, 16:9, flat vector, near-black #09090b canvas, charcoal
> #18181b rounded boxes, thin white #fafafa outlines, teal-cyan #00d4c8 connectors and accents.
> Three stacked horizontal layers, top to bottom, joined by downward arrows: top box labelled
> exactly "Desktop App — UI (Windows · macOS · Linux · iOS · Android)"; middle box labelled
> exactly "ZylForge Kernel — OCCT geometry, units, constraints"; bottom box labelled exactly
> "Local Storage — your data stays on this machine". A fourth dashed charcoal box to the right
> labelled exactly "Optional Sync — remote endpoint" connects to Local Storage with a dashed
> teal line. Small shield glyph on Local Storage. Generous padding, 60/40 negative space at
> right for headline. Sans-serif technical typeface, uppercase layer captions.
> NEGATIVE: no cloud icons with company names, no extra words beyond the exact labels listed,
> no violet, no 3D boxes, no gradients.

**D2 prompt:**

> Governance flow diagram, 16:9, flat vector, near-black #09090b, charcoal #18181b nodes, white
> #fafafa hairlines, teal-cyan #00d4c8 path. Three large rounded stations left-to-right on one
> rail labelled exactly "PROPOSE", "APPROVE", "PROVE", connected by bold teal arrows. Under
> each station a small stack of two sub-chips: under PROPOSE "plan + constraints"; under
> APPROVE "role decision"; under PROVE "evidence + tests" (exact text). A return arc flows
> from PROVE back to PROPOSE labelled exactly "revise". A guardrail bracket above the rail is
> labelled exactly "no unapproved geometry executes". Clean, minimal, generous margins.
> NEGATIVE: no words beyond those listed, no checkmark clichés, no violet, no gradients, no
> icons with faces.

**D3 prompt:**

> Engineering workflow diagram, 16:9, flat vector, near-black #09090b canvas, six charcoal
> #18181b hexagonal stations in one left-to-right flow joined by teal-cyan #00d4c8 arrows,
> white #fafafa hairline detail. Station labels exactly: "Requirement", "Concept", "Detail
> Design", "Simulate", "Manufacture", "Release". A thin dashed feedback arc returns from
> "Simulate" to "Detail Design" labelled exactly "iterate". Under each hexagon a 4 px teal
> tick marks completed progress. Uppercase caption across the bottom reads exactly
> "REQUIREMENT TO RELEASE". Wide side margins.
> NEGATIVE: no words beyond those listed, no clip-art tools, no violet, no 3D extrusion.

**D4 prompt:**

> File formats matrix, 16:9, flat vector table on near-black #09090b: 4 columns × 5 rows,
> charcoal #18181b cells, thin grey #a1a1aa grid. Header row exactly: "Format", "Import",
> "Export", "Notes". Data rows exactly — row 1: "STEP", "yes", "yes", "BREP solid"; row 2:
> "STL", "yes", "yes", "mesh"; row 3: "OBJ", "yes", "yes", "mesh"; row 4: "IGES", "yes",
> "no", "surfaces". Positive cells carry a teal-cyan #00d4c8 tick, negative cells a muted grey
> dash. Bottom caption exactly: "Formats shown are kernel-verified". Monospace for format
> names, sans-serif elsewhere. **Verify every glyph after generation.**
> NEGATIVE: no words beyond those listed, no extra rows, no logos, no violet.

### 3B. Help-article diagrams (🎨 GENERATE — Wave A)

Output root: `apps/desktop/public/media/help/` (directory creation + markdown wiring = G5 code
task). Filenames follow `<article-category>-<article-slug>-diagram.png`.

| # | Filename | Article | Content required (from the article's own placeholder) |
|---|---|---|---|
| H1 | `concepts-canonical-units-diagram.png` | `concepts/canonical-units` | A fact and a bound in different units converging on the canonical unit before comparison; an incompatible unit branching to UNKNOWN. |
| H2 | `concepts-derived-mass-diagram.png` | `concepts/derived-mass` | `Volume (measured) × Density (catalog) → Mass (derived, grams) → constraint comparison mass < bound`. |
| H3 | `concepts-approval-release-authority-diagram.png` | `concepts/approval-release-authority` | Two separate authority lanes — "Engineering Decision & Release Authority (role-scoped, durable, audited)" beside "Geometry-execution ApprovalAuthority (HMAC plan + hashes, short TTL)" — with an explicit "no token crosses between them" barrier note. |
| H4 | `concepts-engineering-constraints-diagram.png` | `concepts/engineering-constraints` | Flow: Proposal with typed constraints → real fact feed (geometry + material) → canonical-unit normalisation → ConstraintEvaluator → SATISFIED / VIOLATED / UNKNOWN → gate/plan decision. |
| H5 | `concepts-decision-states-diagram.png` | `concepts/decision-states` | State machine: DRAFT → SUBMITTED → APPROVED/REJECTED → RELEASED/SUPERSEDED with actions (submit / approve / reject / release / supersede) labelled on arrows; the UNKNOWN-cannot-release guard highlighted. |
| H6 | `concepts-engineering-facts-diagram.png` | `concepts/engineering-facts` | Pipeline: STEP geometry → OCCT measurement → engineering facts (geometry + material) → canonical-unit normalisation → typed constraint evaluator → SATISFIED / VIOLATED / UNKNOWN → gate/plan decision. |
| H7 | `manuals-engineering-constraints-diagram.png` | `manuals/engineering-constraints` | Full constrained flow: Intent → Requirements/Constraints → Engineering Facts → Constraint Evaluation → Gate/Plan decision, three verdict states shown. |

**Shared style prefix (prepend to every H1–H7 prompt):**

> Technical documentation diagram, 16:9, 1920×1080, flat vector on near-black #09090b, charcoal
> #18181b rounded process boxes, white #fafafa hairline connectors, teal-cyan #00d4c8 for the
> primary path, amber #f59e0b only for VIOLATED, muted grey #a1a1aa only for UNKNOWN, verdict
> pills in caps. Sans-serif technical typeface, 600 weight for node labels, 400 for captions,
> generous 8 px-grid spacing, no shadows, no gradients, no 3D. Then append the exact content
> line for that row from the table, listing every label word-for-word as it must appear.
> NEGATIVE: no words beyond the listed labels, no icons with faces, no violet, no stock
> imagery.

> **H3/H4/H5/H6/H7 are label-dense** — generate at 2560×1440 and downscale; if any label
> misrenders, rebuild the base without text and letter the labels in a vector tool.

### 3C. Concept illustrations (manifest `concepts/`)

| # | Filename (`apps/web/public/media/concepts/`) | Manifest id |
|---|---|---|
| C1 | `engineering-os-concept.png` | `conc-architecture` |
| C2 | `ai-governance-concept.png` | `conc-governance` |

**C1 prompt:**

> Editorial concept illustration, 16:9, 3840×2160, isometric cutaway of a dark graphite
> "engineering operating system" machine: layered glass slabs labelled with tiny abstract
> marks (no readable text) — a geometry slab with a wireframe bracket inside, a constraints
> slab with three glowing verdict lamps (teal-cyan, amber, grey), a provenance slab with a
> ledger of etched tick rows, an evidence slab stacking document sheets. Thin teal-cyan #00d4c8
> energy conduits thread the slabs; charcoal #18181b chassis, white #fafafa edge light,
> near-black #09090b surround. Photoreal-leaning 3D render with restrained bloom, wide framing
> with clear lower-left space for caption overlay.
> NEGATIVE: no readable text, no logos, no people, no violet, no floating holograms, no
> circuit-board cliché patterns.

**C2 prompt:**

> Editorial concept illustration, 16:9, 3840×2160, a graphite mechanism of nested gates and
> turnstiles: incoming unmarked proposal tokens arrive on a rail, pass a role-check arch
> (one token deflected down a dead-end), pass an approval valve, and emerge stamped with a
> small cyan seal onto a provenance ledger belt that exits frame. Charcoal #18181b mechanism,
> near-black #09090b field, teal-cyan #00d4c8 for approved flow, muted grey #a1a1aa for
> deflected path, white #fafafa highlights. Slightly elevated three-quarter view, cinematic
> side light, empty upper-right for headline.
> NEGATIVE: no readable text, no checkmark symbols with words, no faces, no violet, no
> fantasy ornament.

---

## 4. Learn lesson media (🎨 GENERATE — Wave A)

**Fact from repo:** `LessonRenderer.tsx` supports `diagram`, `image`, and `video` sections, but
the shipped content (`content/mechanicalDesignFoundations.ts`, 13 lessons) currently contains
**zero** media sections — only text/interactive types. Plan: generate the assets below now
(Wave A), then add the media sections to each lesson as a **G5 code task** (needs
authorization).

Output root: `apps/desktop/public/media/learn/`.
Naming: `learn-<lesson-id>-diagram.png` and `learn-<lesson-id>-cover.jpg` — 26 files, listed
in full below with a **full standalone prompt** for each.

**Shared style prefix (prepend to every diagram prompt):**

> Technical learning diagram for a CAD lesson, 16:9, 1920×1080, flat vector on near-black
> #09090b, charcoal #18181b shapes, white #fafafa line work, teal-cyan #00d4c8 for the active
> element, amber #f59e0b only for mistakes/warnings, muted grey #a1a1aa for background
> references. Clear focal object centre-left, caption band across the bottom third kept free of
> detail for the lesson caption. Sans-serif labels ONLY where a label is specified below;
> otherwise diagram is wordless with symbolic annotations (arrows, dimension ticks).
> NEGATIVE: no paragraphs, no violet, no 3D perspective scenes, no watermarks.

**Shared style prefix (prepend to every cover prompt):**

> Editorial lesson cover illustration, 16:9, 1920×1080, dark graphite studio, single machined
> study object centre-frame lit by a soft teal-cyan #00d4c8 key light from upper-left with
> white #fafafa rim light, near-black #09090b background with gentle vignette, photoreal metal
> and matte surfaces, shallow depth of field, calm studious mood, generous negative space top
> for lesson title overlay added at edit. NEGATIVE: no text, no logos, no faces, no violet.

| # | Lesson id | Diagram filename + per-lesson content (append to diagram prefix) | Cover filename + per-lesson subject (append to cover prefix) |
|---|---|---|---|
| L1 | `lesson-design-process` | `learn-lesson-design-process-diagram.png` — Closed circular flow of six nodes with a return arrow: Define Problem → Research → Generate Concepts → Evaluate & Select → Detailed Design → Build & Test; one node (Evaluate) ringed teal-cyan as "current"; return arrow labelled with a small loop glyph only. | `learn-lesson-design-process-cover.jpg` — a drafting compass and a machined bracket side by side, compass tip touching a faint sketch line that continues into the bracket's edge. |
| L2 | `lesson-coordinate-systems` | `learn-lesson-coordinate-systems-diagram.png` — Right-handed XYZ triad, Z axis vertical and teal-cyan (active), X and Y white; three translucent reference planes labelled exactly "XY (Top)", "XZ (Front)", "YZ (Side)"; a dot marked with a small crosshair sits off-origin with dashed drop lines to each axis (wordless, no coordinates). | `learn-lesson-coordinate-systems-cover.jpg` — a dark metal cube block suspended with faint cyan axis lines passing through it, one axis brighter. |
| L3 | `lesson-units-conventions` | `learn-lesson-units-conventions-diagram.png` — Two parallel dimension bars of visibly different length, left one tagged with an "m" glyph bar and right with an "mm" glyph bar measuring the SAME physical edge, joined by an equals sign in a teal-cyan circle; below, a small mismatch badge in amber with an exclamation glyph. | `learn-lesson-units-conventions-cover.jpg` — a steel ruler and a digital caliper overlapping on graphite, caliper jaws around a small cylinder, cyan readout glow (no digits visible). |
| L4 | `lesson-sketch-planes` | `learn-lesson-sketch-planes-diagram.png` — Isometric cube outline with its three faces as translucent planes; top face highlighted teal-cyan with a small sketch rectangle drawn on it; the other two faces muted grey; small plane-picker widget in the corner as abstract three-rectangle icon. | `learn-lesson-sketch-planes-cover.jpg` — a flat sheet of dark glass tilted in 3D with a glowing cyan rectangle sketched on its surface. |
| L5 | `lesson-sketch-primitives` | `learn-lesson-sketch-primitives-diagram.png` — A single bracket-like closed profile decomposed visually: the same profile shown three times side by side rebuilt from (a) straight segments with endpoint dots, (b) circle with centre cross and radius tick, (c) arc with centre and two angular ticks; each variant ringed in sequence teal-cyan. | `learn-lesson-sketch-primitives-cover.jpg` — three loose chalk-white primitive strokes (line, arc, circle) on a graphite surface, converging toward a small finished metal cam disc. |
| L6 | `lesson-constraints` | `learn-lesson-constraints-diagram.png` — A simple four-line profile with constraint glyphs attached: a horizontal-pair glyph (two short parallel ticks) on the top edge, a coincident glyph (overlapping dots) at one corner, a vertical glyph on the right edge, and a dimension arrow below the base; each glyph inside a small charcoal chip, active chip teal-cyan. | `learn-lesson-constraints-cover.jpg` — a machined plate held in a precision vice, two cyan alignment laser lines grazing its edges. |
| L7 | `lesson-closed-profiles` | `learn-lesson-closed-profiles-diagram.png` — Two profiles side by side: left closed, its interior softly tinted teal-cyan with a solid-fill badge; right open with a visible gap, its attempted fill crossed out with an amber X; a one-way arrow points from left to a small extrude glyph, and a blocked arrow from right stops at a grey barrier. | `learn-lesson-closed-profiles-cover.jpg` — a continuous white wire loop glowing cyan beside a broken wire loop dimmed grey, both resting on graphite. |
| L8 | `lesson-extrusion` | `learn-lesson-extrusion-diagram.png` — Left: flat 2D profile outline. Centre: the same profile swept upward with vertical guide lines and a bold up-arrow. Right: resulting solid, its new side faces tinted teal-cyan; a depth arrow alongside with two tick marks (wordless). | `learn-lesson-extrusion-cover.jpg` — a dark aluminium block mid-emergence from a glowing cyan outline base, motion frozen with fine light streaks upward. |
| L9 | `lesson-booleans` | `learn-lesson-booleans-diagram.png` — Three panels: overlapping cubes showing (a) union — both tinted teal-cyan as one silhouette, (b) subtract — cube A minus cube B with the cut cavity amber-outlined, (c) intersect — only the shared lens volume solid teal-cyan; each panel a small abstract glyph chip in its corner (plus, minus, cross). | `learn-lesson-booleans-cover.jpg` — two dark metal cubes interpenetrating, the overlap region lit cyan, one cube ghosted translucent. |
| L10 | `lesson-step-import` | `learn-lesson-step-import-diagram.png` — Flow: a document glyph with folded corner → arrow → a bounding-box frame descending around a part with corner ticks (unit check beat, tick teal-cyan) → arrow → the part seated with a small shield glyph; a side branch shows an incompatible-unit path diverting to an amber question chip. | `learn-lesson-step-import-cover.jpg` — a wireframe bracket materialising from streaming cyan particles above a matte black pedestal. |
| L11 | `lesson-assembly-basics` | `learn-lesson-assembly-basics-diagram.png` — Two distinct parts (plate, bracket) separated, with mate annotations between them: a touch-mate shown as two opposed flat-face glyphs with a teal-cyan bar, an align-mate as coaxial circle glyphs with a cyan axis line, and one ghosted third part in grey marked with an abstract lock chip. | `learn-lesson-assembly-basics-cover.jpg` — a plate and bracket floating in alignment, faint cyan constraint lines lashing them together, one bolt resting below. |
| L12 | `lesson-materials-intro` | `learn-lesson-materials-intro-diagram.png` — Three material chips stacked (abstract hatch patterns: solid, diagonal, dotted) each feeding a small mass badge; one shared formula strip shown symbolically only: cube glyph × density-grid glyph = weight glyph inside a teal-cyan bracket; amber warning chip on a mismatched hatch. | `learn-lesson-materials-intro-cover.jpg` — three sample coupons (steel, aluminium, polymer) fanned on graphite, cyan light grazing their edges, one coupon lifted by tweezers. |
| L13 | `lesson-dimensions-tolerances` | `learn-lesson-dimensions-tolerances-diagram.png` — A horizontal part edge with a dimension line below: extension lines, arrowheads, and a tolerance zone drawn as a translucent teal-cyan band flanking the nominal line; a zoom bubble shows the band exaggerated with ± tick marks (symbolic, no numerals); one over-limit region hatched amber. | `learn-lesson-dimensions-tolerances-cover.jpg` — extreme close-up of a micrometer anvil closing on a shiny cylinder, cyan scale glow, deep graphite bokeh. |

**Optional lesson videos (Wave A generatable, 3 recommended, add `video` sections in G5):**

| # | Filename | Prompt (append shared video prefix below) |
|---|---|---|
| V1 | `learn-lesson-extrusion-video.mp4` | 6-second loop: 2D profile lifts into a solid, depth guides draw on, solid settles with a cyan verification rim. |
| V2 | `learn-lesson-booleans-video.mp4` | 8-second sequence: union, subtract, intersect performed on the same cube pair in order, each result holding 1.5 s with its glyph chip lighting. |
| V3 | `learn-lesson-step-import-video.mp4` | 8-second sequence: document glyph ingests, bounding box descends for unit check (teal tick), part seats with shield pulse. |

**Shared video prefix:** *"Technical CAD lesson animation, 16:9, 1920×1080, flat vector on
near-black #09090b, charcoal #18181b objects, white #fafafa lines, teal-cyan #00d4c8 active
elements, amber #f59e0b warnings, smooth 30 fps, no text, no logos, no violet, no sound
design required."*

---

## 5. Help & product screenshots (📷 CAPTURE — Wave B, after G2)

**No generation prompts — deliberately.** These must be real captures from the installed app;
each goes to `media/REAL_PRODUCT/desktop/` first (with a `CAPTURE_LOG.md` entry: commit hash,
app version, platform, date, journey ID per `media/README.md`), then copied to its delivery
path. Capture briefs below.

### 5A. Help screenshots (13 placeholder SCREENSHOT markers)

Delivery root (after G5 wiring): `apps/desktop/public/media/help/`.

| # | Filename | Capture brief |
|---|---|---|
| S1 | `concepts-constraint-evaluation-screenshot.png` | Constraint-evaluation panel showing ONE SATISFIED, ONE VIOLATED and ONE UNKNOWN constraint with evidence rows (fact value, bound, source) all visible. |
| S2 | `concepts-evaluation-workspace-screenshot.png` | Full evaluation workspace: fact table + verdict column + selected row expanded to evidence. |
| S3 | `concepts-decision-verification-screenshot.png` | Decision record open on its verification section: test/evidence list with pass states. |
| S4 | `concepts-engineering-decisions-screenshot.png` | Decisions list with statuses (draft/submitted/approved/released) plus one open record. |
| S5 | `concepts-geometry-derived-facts-screenshot.png` | Geometry facts panel with measured values (volume/area/bbox) populated from a real imported part. |
| S6 | `concepts-manufacturing-screenshot.png` | Manufacturing view: CAM/toolpath preview or job pack panel on a real part. |
| S7 | `concepts-material-facts-screenshot.png` | Material facts panel showing catalog material applied and derived mass. |
| S8 | `concepts-curves-screenshot.png` | Viewport with curve geometry selected; selection/inspection readout visible. |
| S9 | `concepts-solids-surfaces-screenshot.png` | Viewport contrasting a solid and a surface body (tree + properties visible). |
| S10 | `concepts-validation-basics-screenshot.png` | Validation results panel with mixed verdicts on a real model. |
| S11 | `manuals-measurement-screenshot.png` | Measurement tool active: distance/area readout against real geometry. |
| S12 | `tutorials-evaluating-constraints-screenshot.png` | Tutorial-state capture: constraint evaluation mid-flow, evidence row expanded. |
| S13 | `tutorials-recording-a-decision-screenshot.png` | Decision composer with filled fields, constraints attached, before submit. |

### 5B. Website/product screenshots (manifest — 14 × `PENDING_CAPTURE`)

Delivery root: `apps/web/public/media/screenshots/<dir>/`.

| # | Filename | Title (manifest) |
|---|---|---|
| S14 | `screenshots/engineering/eng-desktop-modelling.png` | Desktop — Modelling Workspace |
| S15 | `screenshots/engineering/eng-cam-toolpath.png` | Desktop — CAM Toolpath View |
| S16 | `screenshots/engineering/eng-bom-report.png` | Desktop — BOM and Cut-List Report |
| S17 | `screenshots/engineering/eng-assembly.png` | Desktop — Assembly Constraints |
| S18 | `screenshots/engineering/eng-fea.png` | Desktop — FEA Stress Visualisation |
| S19 | `screenshots/engineering/eng-release-cert.png` | Desktop — Release Certificate |
| S20 | `screenshots/zylcode/code-repo-graph.png` | ZylCode — Repository Dependency Graph |
| S21 | `screenshots/zylcode/code-planning.png` | ZylCode — Multi-Agent Planning |
| S22 | `screenshots/zylcode/code-evidence.png` | ZylCode — Verification Evidence Package |
| S23 | `screenshots/android/learn-android-lesson.png` | Learn — Android Lesson View |
| S24 | `screenshots/android/learn-android-materials.png` | Learn — Android Materials Library |
| S25 | `screenshots/android/learn-android-quiz.png` | Learn — Android Quiz |
| S26 | `screenshots/ios/learn-ipad-lesson.png` | Learn — iPad Lesson View |
| S27 | `screenshots/ios/learn-ios-achievements.png` | Learn — iOS Achievements |

> ⚠️ G2 gate: S14–S19 may only be captured once the corresponding desktop journeys are
> verified LIVE with evidence. S20–S22 depend on ZylCode surfaces — verify their real status
> before capture (if scaffold, capture would be dishonest → keep `PENDING_CAPTURE`).

### 5C. REAL_PRODUCT workflow recordings (📷 Wave B)

Root: `media/REAL_PRODUCT/workflow/` (+ `CAPTURE_LOG.md` rows).

| # | Filename | Recording brief |
|---|---|---|
| R1 | `step-import-journey.mp4` | Launch → import STEP → fit → select face → measure → save → reopen (state restored) — one continuous take, timer visible in OS clock. |
| R2 | `export-journey.mp4` | Model → export STEP/STL → open exported file in independent viewer → dimensions match. |
| R3 | `recovery-journey.mp4` | Force-quit mid-edit → relaunch → recovery offered → document restored. |
| R4 | `approval-journey.mp4` | Proposal with constraint → verdicts shown → approval step → release certificate produced. |
| R5 | `constraint-violation-journey.mp4` | Violate a typed constraint deliberately → VIOLATED verdict + gate blocks release. |

### 5D. Legacy help/education captures (📷 Wave B / ⛔ Wave C)

From `docs/media-prompts.md` (still valid, still capture-only): `ai-guide-actions.png`,
`ai-guide-assistant.png`, `ai-guide-context.png`, `ai-guide-intent.png`,
`ai-guide-model.png`, `ai-guide-validation.png`, `ai-guide-workflows.png`,
`modelling-extrude-demo.gif`, `modelling-boolean-demo.gif`, `modelling-fillet-demo.gif`,
`modelling-loft-demo.gif`, `modelling-sweep-demo.gif`, `modelling-revolve-demo.gif`,
`validation-measurements.png`, `validation-release-certificate.png` — **Wave B** (real app
features). `education-course-overview.png`, `education-assignment.png`,
`education-portfolio.png`, `institution-governance.png`, `institution-user-management.png` —
**⛔ Wave C / G8**: education & institution domains are scaffold today; do not capture until
those surfaces genuinely exist.

---

## 6. Badge & gamification icon set (🎨 GENERATE — Wave A)

Root: `apps/desktop/public/media/badges/` (align final names to the gamification config
before wiring; see `docs/GAMIFICATION_MEDIA_ANIMATIONS.md`).

Shared prefix: *"Achievement badge icon, 1:1, 1024×1024 PNG with transparency, circular
medallion: charcoal #18181b brushed-metal disc, 4 px teal-cyan #00d4c8 rim, single white
#fafafa emblem centred, flat-with-subtle-metal style, readable at 48 px, no text, no ribbons,
no violet, no photoreal faces."* — then the emblem:

| # | Filename | Emblem |
|---|---|---|
| B1 | `badge-first-lesson.png` | Open book with one cyan bookmark tick. |
| B2 | `badge-sketch-master.png` | Pencil tip touching a closed rectangle profile. |
| B3 | `badge-constraint-solver.png` | Padlock whose shackle is a right-angle constraint glyph. |
| B4 | `badge-assembly-pro.png` | Two interlocking L-blocks. |
| B5 | `badge-export-hero.png` | Arrow exiting a document outline. |
| B6 | `badge-streak-7.png` | Single stylised flame with a small "7"-free septet of dots arc. |
| B7 | `badge-course-complete.png` | Laurel-free rosette with a checkmark core. |
| B8 | `badge-release-signer.png` | Shield with a seal ring. |

---

## 7. Social, web & deck imagery (🎨 GENERATE — Wave A)

Root for web: `apps/web/public/media/social/`.

| # | Filename | Status | Prompt |
|---|---|---|---|
| W1 | `social/og-image.png` | ✅ EXISTING | Do not regenerate. |
| W2 | `social/card-linkedin.png` | 🎨 (1200×627) | *Wide social card, near-black #09090b, left half clean for headline; right half: a machined dark-metal bracket floating with a thin teal-cyan #00d4c8 verification ring and three faint verdict lamps (cyan, amber, grey) orbiting it, soft studio light, photoreal metal, white #fafafa hairline frame inset 24 px. NEGATIVE: no text, no logos, no violet.* |
| W3 | `social/card-x.png` | 🎨 (1600×900) | *Wide social card, graphite field with a single glowing 2D sketch rectangle mid-morph into a wireframe cube, teal-cyan #00d4c8 edges, deep vignette, left third empty for copy. NEGATIVE: no text, no logos, no violet.* |
| W4 | `deck-gov-cover.png` | 🎨 (1920×1080) | *Presentation cover art, 16:9: dark graphite Nigerian federal-procurement-appropriate tone — abstract precision: a machined seal disc with concentric teal-cyan #00d4c8 rings on near-black #09090b, hairline grid, no national symbols, no emblems, no flags, no text, restrained and official, generous centre-top space for deck title.* |
| W5 | `deck-university-cover.png` | 🎨 (1920×1080) | *Presentation cover art, 16:9: graphite academic-technical mood — a wireframe graduation-cap geometry constructed from CAD lines (cap as an extruded profile with dimension ticks), teal-cyan #00d4c8 line glow on near-black #09090b, subtle blueprint grid, no text, no crests, no faces, title space centre.* |
| W6 | `films/hero/hero-poster.jpg` | 🎨 (via §1.1) | First clean frame of hero film or dedicated still from same prompt. |
| W7 | `brand/*`, `apple-touch-icon.png`, favicons | ✅ EXISTING | The 16 provisional SVG logos + existing PNG icons are canonical; do NOT regenerate from `docs/media-prompts.md`'s older blue-palette icon prompts (superseded by current marks). |

---

## 8. What NOT to generate (explicit exclusions)

1. **Any screenshot, recording, or "demo GIF" of product UI** — capture-only (§5).
2. **Evidence artifacts** (`.evidence/`, `.verified-install/`) — runtime only, ever.
3. **Logo geometry** — ident must animate the real SVG (§1.7).
4. **Education/Institution UI** — ⛔ until G8 surfaces exist.
5. **FEA results imagery** — no fabricated stress fields in ANY generated film or concept.
6. **Compliance/certification marks, national emblems, store badges** — prohibited everywhere.

---

## 9. Generation settings cheat-sheet

| Type | Ratio | Master res | Format | Notes |
|---|---|---|---|---|
| Films | 16:9 | 3840×2160 | MP4 H.264 (webm VP9 for hero) | 24/30 fps; poster JPG per film |
| Ident | 16:9 + 1:1 + alpha | 1920×1080 / 1080×1080 | MP4 + WebM (alpha) | SVG-sourced only |
| Concept loops | 16:9 | 1920×1080 | MP4 | silent |
| Diagrams | 16:9 | 1920×1080 (→2560×1440 if label-dense) | PNG | verify labels 100 % |
| Concepts | 16:9 | 3840×2160 | PNG | |
| Lesson art | 16:9 | 1920×1080 | PNG / JPG covers | |
| Badges | 1:1 | 1024×1024 | PNG (alpha) | legible at 48 px |
| Social | per §7 | per §7 | PNG | |

**Universal negatives:** no text unless a label list is provided · no logos · no violet/purple
· no fabricated results/data · no faces in generated product films · no watermark.

---

## 10. Manifest status checklist (post-delivery)

When each item ships, update `apps/web/public/media/manifest.json`:

- [ ] 7 films: `PLACEHOLDER` → `DELIVERED` (add `provenance`: tool/model/date)
- [ ] 14 screenshots: `PENDING_CAPTURE` → `CAPTURED` (+ capture log rows)
- [ ] 4 diagrams: `PENDING_CREATION` → `DELIVERED`
- [ ] 2 concepts: `PENDING_CREATION` → `DELIVERED`
- [ ] 16 logos: unchanged (`PROVISIONAL_LOCAL_RELEASE_CANDIDATE` — promotion is a brand-gate
      decision, not a media task)
- [ ] REAL_PRODUCT: `CAPTURE_LOG.md` row per capture (commit, version, platform, date,
      journey ID) — required by `media/README.md`

---

*Generated 2026-09-22 as part of the forensic state audit. Media generation itself is
authorized by request; wiring generated files into components/markdown is a code change and
belongs to Priority Group G5 (requires separate authorization).*

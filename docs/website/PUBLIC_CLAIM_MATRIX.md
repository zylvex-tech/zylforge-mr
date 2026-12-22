# Public Claim Matrix

Reviewed 2026-09-17 against original baseline `15c212a` and intended continuation `5cae625`. This revision replaces unsupported verification assertions in the inherited matrix. It is a publication gate, not proof that a product or service is released.

## Rules

Allowed statuses: AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT, BETA, PREVIEW, PLANNED, RESEARCH, RETIRED, UNVERIFIED. These are the owner's website vocabulary; they do not replace the separate desktop capability vocabulary or document lifecycle.

No row in this audit qualifies for AVAILABLE_SERVICE, VERIFIED_DEVELOPMENT or BETA on the evidence gathered. The web build passed; product runtime, release and commercial service verification were not performed. Test file existence is not a passing test result. Historical reports are dated leads, not current runtime artifacts. UNVERIFIED means withhold the positive assertion; factual scope/limitation wording may be used on the listed pages. PREVIEW describes educational/demo scope and never grants download availability. PLANNED describes intended work, not delivery commitments.

Approved identity copy is recorded separately below because brand wording is not a service-availability claim. Do not label corporate identity AVAILABLE_SERVICE or pretend a corporate registry document was inspected. Review date is the audit date, not product validation date. Owners below are proposed accountable roles, not confirmed appointments.

## Approved identity wording

| ID | Wording | Authority | Publication boundary |
|---|---|---|---|
| ID-001 | ZylForge — Engineering OS by Zylvex Technologies | `docs/brand/BRAND.md`, Canonical identity | Product relationship, all pages; no capability inference |
| ID-002 | ZylForge is a product of Zylvex Technologies Limited. | `docs/brand/BRAND.md`, Legal entity | Footer/company; ZylForge is not a separate corporation |
| ID-003 | Build software. Engineer the physical world. | Owner's master task | Positioning headline; explain current status nearby |
| ID-004 | Engineering Intelligence. Proven by Evidence. | `docs/brand/BRAND.md` | Brand promise, not proof that a particular result is validated |
| ID-005 | Engineered in Nigeria. Built for the world. | `docs/brand/BRAND.md` | Origin/positioning |
| ID-006 | From Intent to Engineered Reality. | `docs/brand/BRAND.md` | Campaign wording |

No personal addresses, phone numbers, tax identifiers or personal documents should be copied from older material. Identity authority does not approve logo artwork.

## Material claim ledger

Every row has the required fields. Paths are repository-relative. N/A explicitly means the field does not apply; missing evidence is stated rather than invented. Allowed pages permit only the restricted wording and limitations in the row.

| Claim ID | Product | Proposed public wording | Status | Source-code evidence | Test evidence | Runtime evidence | Release/version | Known limitations | Owner | Last review | Allowed website pages |
|---|---|---|---|---|---|---|---|---|---|---|---|
| CLM-001 | Engineering | ZylForge Engineering is under development; availability depends on the published release evidence. | UNVERIFIED | `apps/desktop`, `crates/kernel` | Product suites not run in this audit | Not yet verified | Source inspected at 15c212a; public release unverified | No production-ready or released label | Product owner — assignment pending | 2026-09-17 | `/`, `/products/zylforge-engineering/`, `/releases/` |
| CLM-002 | Engineering geometry | The repository contains OCCT-based geometry integration; supported operations will be listed with release-specific evidence. | UNVERIFIED | `crates/kernel/src/geometry/mod.rs`, `occt_ffi.rs`, `session.rs` | No current kernel test run; prior counts not adopted | Not yet verified | 15c212a source | No count of verified operations or universal kernel-proof claim | Engineering owner — pending | 2026-09-17 | `/products/zylforge-engineering/`, `/evidence/`, `/limitations/` |
| CLM-003 | FEA | Analysis capability and its validated scope are under review. | UNVERIFIED | `crates/kernel/src/fea/mod.rs`, `solver.rs`, `mesher.rs` | No current benchmark run | Not yet verified | 15c212a source | No numeric accuracy, automatic continuous FEA, certification, or safety-factor claim | Analysis owner — pending | 2026-09-17 | `/products/zylforge-engineering/`, `/limitations/` |
| CLM-004 | CAM | Manufacturing output requires a documented review of the target machine and process. | UNVERIFIED | `crates/kernel/src/cam/mod.rs`, `gcode.rs`, `toolpath.rs` | No current CAM run | No machine/simulator artifact verified | 15c212a source | No strategy counts, verified Haas output, collision or shop-floor readiness claims | Manufacturing owner — pending | 2026-09-17 | `/products/zylforge-engineering/`, `/limitations/` |
| CLM-005 | Engineering file formats | File-format support is version-specific; consult release evidence before relying on an import or export workflow. | UNVERIFIED | `crates/kernel/src/geometry/isolated_parser.rs`; `docs/audit/CURRENT_PRODUCTION_TRUTH.md` | Historical parser results only; not rerun | Installed GUI flow not verified by this audit | 15c212a source | No blanket STEP/STL/IGES compatibility or round-trip guarantee | Interoperability owner — pending | 2026-09-17 | `/products/zylforge-engineering/`, `/developers/`, `/limitations/` |
| CLM-006 | Local-first | Local workflows and optional provider connections have different data boundaries. Review the selected workflow and provider. | UNVERIFIED | `docs/audit/CURRENT_PRODUCTION_TRUTH.md` describes local and external provider paths | No egress audit or provider test in this task | Not yet verified | 15c212a source | Reject universal air-gapped, zero telemetry, never leaves device and local ONNX assertions | Security owner — pending | 2026-09-17 | `/trust/`, `/products/zylforge-engineering/`, `/limitations/` |
| CLM-007 | Integrity | Cryptographic integrity is distinct from engineering validation and certification. | UNVERIFIED | `crates/kernel/src/release.rs`, `release_tests.rs`; `docs/brand/ENGINEERING_DOCUMENT_STANDARD.md` | Release tests located, not executed | No signed artifact verified here | 15c212a source | No universal sealing claim; signature semantics require a scoped implementation review | Security owner — pending | 2026-09-17 | `/trust/`, `/evidence/`, `/limitations/` |
| CLM-008 | Approval | Engineering approval must be assessed for each workflow; visual status does not approve a design. | UNVERIFIED | `crates/kernel/src/approval.rs`; `docs/brand/BRAND.md` | No approval suite executed | Not yet verified | 15c212a source | Reject every operation is human-approved and AI can never execute assertions without full path evidence | Engineering owner — pending | 2026-09-17 | `/trust/`, `/limitations/` |
| CLM-009 | Job Pack service | Request a ZylForge 48-Hour Fabrication Job Pack. Scope and turnaround are subject to review and acceptance. | UNVERIFIED | No service backend verified; document family in `docs/brand/ENGINEERING_DOCUMENT_STANDARD.md` | N/A for human service; no approved sample checked | No service delivery/intake evidence verified | Service release unverified | Name is the owner's proposed offer, not an unconditional SLA. No prices or instant checkout | Services owner — pending | 2026-09-17 | `/`, `/services/`, `/services/fabrication-job-pack/`, `/request-quote/` |
| CLM-010 | BOM/cut-list service | Request a quote for a BOM, cut list and material schedule appropriate to your project. | UNVERIFIED | Document standard defines possible pack sections; no operational service implementation verified | No reviewed deliverable/test basis checked | Not yet verified | Service release unverified | No precision, optimization, validated quantities or universal material scope guarantees | Services owner — pending | 2026-09-17 | `/services/`, `/services/bom-cut-list/`, `/request-quote/` |
| CLM-011 | ZylCode | ZylCode: planned software-development workflow from project understanding through verification and evidence. Release readiness is not established. | PLANNED | ZylCode-specific source location not established by repository search | No product tests or current CI run identified | Not yet verified | No verified release | Owner reports failing cross-platform CI; current run URL/status not independently checked. Never claim release-ready | ZylCode owner — pending | 2026-09-17 | `/products/zylcode/`, `/roadmap/`, `/releases/` |
| CLM-012 | Android Learn | Android learning previews illustrate engineering concepts; they are not kernel-validated engineering results. | PREVIEW | `app/src/main/assets/viewport.html`, `ui/components/ThreeViewport.kt`, education source | Historical `docs/mobile/VERIFICATION_REPORT.md`; not current test evidence | No device/emulator run in this audit | Current distribution unverified | No lesson/operation counts, device verification, BETA or public download claim | Android owner — pending | 2026-09-17 | `/products/zylforge-learn/`, `/learn/android/`, `/limitations/` |
| CLM-013 | Android social auth | Google and GitHub buttons are not functioning sign-in paths in the inspected screen. | UNVERIFIED | `ui/screens/auth/AuthScreen.kt:331,338` empty handlers; `auth/FirebaseAuthService.kt` contains adapter methods | Not run | Not yet verified | 15c212a source | Adapter existence is not wired end-to-end OAuth. Do not assert no auth code exists | Android owner — pending | 2026-09-17 | `/learn/android/`, `/limitations/` |
| CLM-014 | Android AI Tutor | AI Tutor behavior depends on the configured service; verify its scope before relying on its responses. | UNVERIFIED | `ZylForgeApplication.kt` selects `LLMTutorService` or local `SuperIntelligentAiTutorService` | Not run | No configured-provider run | 15c212a source | No production AI, solver correctness, offline-all-features or unlimited service claim | Android owner — pending | 2026-09-17 | `/learn/android/`, `/limitations/` |
| CLM-015 | Android billing | Production purchases and entitlement verification are not established by this website audit. | UNVERIFIED | `billing/PlayBillingService.kt`, `DemoBillingService.kt`, application bindings | Not run | No purchase verification; no transaction attempted | No verified public release | Adapters and demo fallback exist; no website payment activation or subscription availability claim | Commercial owner — pending | 2026-09-17 | `/learn/android/`, `/limitations/` |
| CLM-016 | Android offline learning | Bundled learning content and local preferences exist; offline capability needs release-specific verification. | UNVERIFIED | `app/src/main/assets/education`, `data/PreferencesRepository.kt` | Not run | Not yet verified | 15c212a source | Do not extend bundled-content scope to all AI/auth/billing paths | Android owner — pending | 2026-09-17 | `/learn/android/`, `/trust/` |
| CLM-017 | iOS Learn | ZylForge Learn for iOS is in development. | PLANNED | `ios/ZylForgeEducation`; `docs/ios/APP_STORE_READINESS.md` | Signed build not verified; Windows audit did not run Xcode | No signed simulator/device/distribution artifact checked | In development; no release asserted | No TestFlight/App Store availability, signed-runtime or app-store badge claim | iOS owner — pending | 2026-09-17 | `/products/zylforge-learn/`, `/learn/ios/`, `/roadmap/` |
| CLM-018 | Hosted accounts | Hosted account availability has not been verified. | UNVERIFIED | `docs/audit/CURRENT_PRODUCTION_TRUTH.md` reports hosted identity boundary unresolved | Not run | No sign-in attempted | No release established | No website Sign In button until production path verified | Identity owner — pending | 2026-09-17 | `/limitations/`, `/roadmap/` |
| CLM-019 | Cloud sync | Cloud synchronization remains outside the verified release scope. | PLANNED | `docs/mobile/INSTITUTION_INTEGRATION_SEAMS.md`, `docs/mobile/EDUCATION_PRODUCT_ARCHITECTURE.md` are planning sources | No sync tests run | Not yet verified | Future scope | No synchronization or collaboration availability claim | Cloud owner — pending | 2026-09-17 | `/roadmap/`, `/limitations/` |
| CLM-020 | Institutions | Institutional administration is a roadmap area; campus deployment and central role management are not verified here. | PLANNED | `docs/mobile/INSTITUTION_INTEGRATION_SEAMS.md`; existing university web assertions are not evidence | No institutional acceptance tests | Not yet verified | Future scope | No one-license-every-lab, student-data, academic-integrity or operational RBAC guarantees | Education owner — pending | 2026-09-17 | `/solutions/`, `/roadmap/`, `/limitations/` |
| CLM-021 | Marketplace / Pass / Earn | These services are not established as available. | UNVERIFIED | No verified product-specific source/release mapping in this audit | None verified | None verified | No verified release | No active purchase, reward, marketplace or pass CTAs | Commercial owner — pending | 2026-09-17 | `/limitations/`, `/roadmap/` |
| CLM-022 | Entitlement names | Individual, Professional, Enterprise, Education & Research are approved entitlement names; availability and allocation are separate. | PLANNED | `docs/brand/BRAND.md`, Product architecture | N/A for names; enforcement not tested | No operational entitlement evidence checked | Brand v2.0, 2026-09-16 | No invented prices, enabled plans or included features | Commercial owner — pending | 2026-09-17 | `/roadmap/`, `/request-quote/` |
| CLM-023 | Engineering standards | No certification or standards-compliance claim is approved by this matrix. | UNVERIFIED | No applicable certificate or scoped conformity assessment reviewed | None verified | None verified | N/A | Do not claim ISO/ASME/AS9100 certification; absence of audit evidence does not prove no certificate exists anywhere | Compliance owner — pending | 2026-09-17 | `/trust/`, `/limitations/` only as limitation |
| CLM-024 | Breadth / performance | Numerical capability and performance assertions are withheld pending evidence. | UNVERIFIED | Legacy sites and plans are claims, not proof | No benchmark/count audit completed | None verified | N/A | Reject 1,000 modules, 50 agents, test counts, measured percentage gains and substituted unsupported counts | Product owner — pending | 2026-09-17 | `/limitations/` only; positive assertions prohibited everywhere |
| CLM-025 | Aerospace | Software output must not be represented as certified flight hardware. | UNVERIFIED | No certified project or approved physical result reviewed | None verified | None verified | N/A | No invented physical customer work or flight certification; avoid unreviewed legal claims about required signatories | Engineering owner — pending | 2026-09-17 | `/limitations/`, `/trust/` only as limitation |
| CLM-026 | Themes | The website theme mapping is provisional; canonical eight-theme parity is not established. | UNVERIFIED | Desktop `domain/theme.ts`; Android `ui/theme`; iOS `Theme`; web `theme/themeRegistry.ts` | Desktop tests assert six IDs but were not run; web theme tests absent | All-eight behavior/persistence not verified | Web source 5cae625 | Inherited values/names differ from sources; no brand or WCAG validation inferred | Design owner — pending | 2026-09-17 | `/limitations/`, theme selector explanation |
| CLM-027 | Contact intake | Requests are accepted only when the configured server confirms acceptance. | UNVERIFIED | Public `https://www.zylforge.com/app.js`: JSON POST send_mail.php and status PASS contract | No submission test authorized/performed | Public client read only; delivery not verified | Retrieved 2026-09-17 | Validation, spam controls, retention, delivery and ownership unknown; no fake success | Services owner — pending | 2026-09-17 | `/contact/`, `/request-quote/` with availability disclosure |
| CLM-028 | Media | Product captures and illustrations will be identified by their evidence status. | PLANNED | Imported public media lacks a reviewed provenance manifest | No provenance/rights validation | No captures verified in this audit | Files at 5cae625 plus untracked JPEGs | Names do not prove real builds, clients, solver outputs, fabrication or approval | Media owner — pending | 2026-09-17 | All media-bearing pages after review |

## Removed inherited evidence assertions

The prior matrix asserted 543 passing kernel tests, 24 FEA benchmarks, 4.2% analytical agreement, verified syntax simulation, Redmi A3 Pro runtime verification and operational service delivery without linking reproducible artifacts. This revision does not retain those as evidence. It also removes guessed source paths, release numbers, role appointments, material counts and automatic certification descriptions. ZylCode's CI restriction remains an owner-supplied restriction, not an independently observed current GitHub result.

The Android 2026-09-10 report is a historical lead: newer source includes external-service adapters, and source inspection contradicts some of that report's absence claims. Conversely adapters do not establish operational external services. Review source, tests, runtime artifact and release together before changing a status.

## Promotion gate

For any positive availability/capability promotion, record an actual source revision, reproducible test command/output, artifact path and capture date, installed/runtime platform, release/distribution evidence, limitations, accountable reviewer and allowed pages. For human services add operational intake evidence, approved sample/scope, turnaround terms and delivery ownership. A slogan, document template, passing web build or decorative screenshot cannot satisfy this gate.

## Website-only continuation evidence — 2026-09-18

The original review rows retain their 2026-09-17 product evidence baseline. The local website work does not upgrade desktop/mobile/solver/service claims to VERIFIED_DEVELOPMENT or AVAILABLE_SERVICE.

- CLM-026: Eight website themes now pass local browser switching/persistence checks and tested text/button token pairs meet 4.5:1. Canonical cross-platform eight-theme parity is still UNVERIFIED. The mapping remains provisional; these checks do not establish full WCAG conformity.
- CLM-027: The candidate has no configured server endpoint. It prepares a local text draft and optionally opens the user's mail client. Fake-response unit tests exercise the future same-origin JSON/PASS adapter, including failed HTTP, malformed data and network failure. No messages were sent; live acceptance, spam controls, retention and delivery remain UNVERIFIED.
- CLM-028: Website concept diagrams and pending-capture frames are explicitly labelled. Genuine desktop/mobile product captures remain missing. The four SVG logos are PROVISIONAL_LOCAL_RELEASE_CANDIDATE only; production approval NOT GRANTED and trademark clearance NOT VERIFIED.
- Public product wording is implemented in `apps/web/src/content/products.ts` and `information.ts`; the homepage uses the same restricted scope in `apps/web/src/site/Home.tsx`. No verified-capability counts, certifications, prices, store downloads, solver readouts or testimonials were added.

Evidence: [browser results](evidence/website-browser-checks.json), [media ledger](evidence/media-manifest.json), [implementation report](ZYLFORGE_WEB_V1_IMPLEMENTATION_REPORT.md). Evidence timestamps distinguish website behavior from product validation.

---

## Product-evidence continuation — 2026-09-28

The 2026-09-17 rows above are **unchanged**. They remain the record of what was known at that
revision. This section adds rows for capabilities that did not exist then, and it adds a
capability-class vocabulary so that a website reader can tell a runtime-verified behaviour from a
planned one.

Source of the new rows: the engineering repository `C:\Projects\zylforge-mr`, inspected **read-only**
on 2026-09-28 at `main` @ `49c5abe`. The website repository was not merged with it and no file in it
was modified. Every state below is quoted from a dated artefact in that repository; nothing here is
inferred from source code existing.

### Capability classes (this revision)

| Class | Meaning | Permitted public treatment |
|---|---|---|
| **VERIFIED CURRENT CAPABILITY** | A named behaviour was executed on an installed build and the result was measured and recorded. | May be described as something the product does, with the measurement and its date. |
| **DEVELOPING CAPABILITY** | Implemented and tested in the repository, but not confirmed on an installed runtime. | May be described as under active development. Must not be described as working or available. |
| **PLANNED DIRECTION** | Designed and intended; not implemented to a standard that can be shown. | May be described as a direction, never as a feature. |
| **CONCEPT / RESEARCH** | Explored, documented or prototyped only. | May be described as exploration. Never as a product behaviour. |
| **NOT PUBLICLY CLAIMABLE** | No admissible evidence, or a claim previously withdrawn. | Must not appear as a positive assertion on any page. |
| **AVAILABLE HUMAN SERVICE** | Not a product capability. A human-delivered service that is genuinely offered, with its scope agreed per job. | May be described as an offer, with the review step and the absence of a price or turnaround attached. Never as automated delivery. |

**One extension to the brief's five classes is recorded deliberately.** The brief's five classes
describe *product* claims, and the fabrication Job Pack is not a product capability — it is a
human-delivered service, and no product claim about it would be accurate in either direction. Classing
it VERIFIED CURRENT CAPABILITY would imply a product behaviour that does not exist; classing it
PLANNED DIRECTION would deny a service that is genuinely offered. `AVAILABLE HUMAN SERVICE` is added
for that one row, and for that reason only.

**Identity wording is not classed here.** Corporate identity is not a capability claim and the
2026-09-17 §Approved identity wording table above already governs it. The continuation section adds
no identity row: the ZylForge / Zylvex relationship continues to be governed by **ID-002**, unchanged.

### The rule this revision exists to enforce

**`RUNTIME_VERIFIED` may never be inferred from `IMPLEMENTED`, from `TESTED`, or from `UI_WIRED`.**

Those three words describe the repository, not the product. A kernel function can exist, its unit
test can pass, and its control can render in the interface, while the behaviour has never once been
exercised on a build a user could install. Three of the four capabilities below are in exactly that
position, and the website wording differs between them for that reason alone.

### New claim rows

| Claim ID | Product | Proposed public wording | Class | Capability ID | Evidence path | Last verification | Prohibited overclaim |
|---|---|---|---|---|---|---|---|
| CLM-029 | Engineering geometry | ZylForge's deterministic solid modelling executes real boolean geometry in an isolated OCCT kernel, and a cut operation has been measured end to end on an installed build. | VERIFIED CURRENT CAPABILITY | CAD-009 | `.evidence/master-2026-09-27/CAD009_RUNTIME_JOURNEY.md`; `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` | 2026-09-27 | No "any part you can draw"; no claim that a profile can be placed anywhere — origin-anchored profiles are a documented limit; no claim that the viewport and the operation panel agree, because they do not yet. |
| CLM-030 | Engineering geometry | Cut Extrude is a distinct operation with its own target, profile and depth, and its result survives save, reopen, undo and redo. | VERIFIED CURRENT CAPABILITY | CAD-009 | `.evidence/master-2026-09-27/cad009-state-{1,2,3}.zylforge.json`; `crates/kernel/src/model/regenerate.rs` | 2026-09-27 | No claim of general boolean modelling; no claim of a face-stable reference system — face ids do not survive regeneration and the build says so. |
| CLM-031 | Engineering sketching | ZylForge includes a 2D sketch tool that produces constrained line geometry, and its solver is exercised by automated tests in the repository. | DEVELOPING CAPABILITY | CAD-003 | `apps/desktop/src/components/engineering/SketchCanvas.tsx`; `docs/audit/FORENSIC_CONTINUATION_2026-09-27.md` | 2026-09-27 | Must not read as "drawing is verified on the installed app" — the installed runtime record is absent. No sketch undo/redo claim; canvas-local undo is not implemented. |
| CLM-032 | Engineering sketch solver | The sketch solver resolves lines, circles and the common constraint set; arcs and splines are a documented kernel gap. | DEVELOPING CAPABILITY | CAD-003 / solver | `docs/audit/SKETCH_SOLVER_RECONCILIATION_2026-09-27.md` | 2026-09-27 | No "fully constrained sketching"; no claim of arc or spline solving in the kernel; tangent semantics are simplified in the kernel and must not be presented as full tangency. |
| CLM-033 | Engineering workplanes | ZylForge's parametric foundation now includes geometric base and offset workplane architecture with sketch attachment and deterministic regeneration under active verification. | DEVELOPING CAPABILITY | CAD-013 | `crates/kernel/src/model/workplane.rs`; `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` §7 | 2026-09-27 | **Do not write "fully production-ready workplane system".** Installed-runtime verification is BLOCKED, and planar-face attachment is not implemented — only base and offset planes exist. |
| CLM-034 | Engineering provenance | ZylForge records structured engineering events at the boundaries of an operation — intent, approval or rejection, execution, measurement, save, reopen, verification — with the build and session they belong to. | VERIFIED CURRENT CAPABILITY | SYS-001 | `crates/kernel/src/telemetry.rs`; `apps/desktop/src-tauri/src/commands/telemetry.rs`; `.evidence/telemetry.jsonl` | 2026-09-27 | No claim of a network or cloud audit service; the sink is a local JSONL file. No claim that every action is recorded — the buffer flushes on an explicit call. Never claim a signed or tamper-proof record. |
| CLM-035 | Engineering provenance | A verification event is only emitted when work actually ran; skipped, mocked or simulated work cannot produce a pass. | VERIFIED CURRENT CAPABILITY | SYS-001 | `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` §8 | 2026-09-27 | Do not extend this to a general product guarantee — it is a property of the telemetry emitter, not of every code path. |
| CLM-036 | Engineering approval | A consequential geometry operation is planned, shown, and then separately approved before it executes. | DEVELOPING CAPABILITY | CAD-009 / approval gate | `apps/desktop/src-tauri/src/commands/geometry.rs` | 2026-09-27 | Must not read as "every operation is human-approved in all workflows" — the existing 2026-09-17 CLM-008 prohibition still applies unchanged. |
| CLM-037 | Engineering AI | The AI engineer interprets an engineering intent and proposes a typed operation; the operation is executed by deterministic kernel tools rather than by the model. | DEVELOPING CAPABILITY | AI Engineer | `docs/audit/AI_ENGINEER_RUNTIME_COMMISSIONING_2026-09-25.md` | 2026-09-25 | **No multimodal or image-understanding claim.** Vision remains UNVERIFIED without a real multimodal provider journey. No claim of autonomous engineering. No claim that a provider is configured by default. |
| CLM-038 | Engineering modelling breadth | Revolve, Hole, Shell, patterns, mirror, sweep and loft are engineering roadmap items. | PLANNED DIRECTION | Wave B | `docs/audit/ZYLFORGE_MASTER_EXECUTION_REPORT_2026-09-27.md` | 2026-09-27 | Must not be presented as available, and must not be presented as "coming soon" with a date. Source code existing is not delivery. |
| CLM-039 | Engineering test totals | *(no public wording)* | NOT PUBLICLY CLAIMABLE | — | `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` §4 records 868 passing workspace tests at that gate; `docs/audit/SKETCH_SOLVER_RECONCILIATION_2026-09-27.md` records 793 in a different run. | 2026-09-27 | **A test count is not a marketing claim and must not appear on the site.** Two dated records disagree, which is itself the reason: the number tracks a working tree, not a release. |
| CLM-040 | Fabrication Job Pack service | A fabrication job pack is a human-reviewed deliverable assembled from your requirement; scope, deliverable and timing are agreed during review. | AVAILABLE HUMAN SERVICE | — | No automated delivery backend exists; the website prepares a local draft only. | 2026-09-28 | **Do not imply that job packs are generated autonomously by AI.** The service may use ZylForge-supported engineering workflows; it does not claim unsupported automation, a fixed turnaround, a price, or automatic acceptance. |
| CLM-041 | ZylForge flagship mark | The site serves the owner-supplied ZylForge artwork as its identity. | NOT PUBLICLY CLAIMABLE | — | Owner-supplied `zylforge-logo.jpeg`, `zylcode-logo.jpeg`, `zylvex-logo.jpeg` (2026-09-28); derived by `apps/web/scripts/derive-brand-logos.py`; record: `docs/website/BRAND_LOGO_USAGE_2026-09-28.md` | 2026-09-28 | **A brand asset is not a capability claim and must never be presented as evidence of one.** It establishes nothing about availability, a build, a file format or any capability. The earlier revision recorded this as BLOCKED because no approved source existed; the owner then supplied one, so no mark was recreated and none is now provisional. Rights and trademark clearance remain open, and the superseded home-screen icon's approval was **not** carried forward because it named a different file. |

### Supersession recorded

Two 2026-09-27 documents disagree, and the later one governs.

- `docs/audit/FORENSIC_CONTINUATION_2026-09-27.md` (06:37) records CAD-013 and SYS-001 as
  **NOT_IMPLEMENTED** and CAD-009 as **UI_WIRED; TESTED; UNVERIFIED**. It was written *before* the
  Wave-A implementation and its own "next wave" paragraph names the work Wave A then did.
- `docs/audit/WAVE_A_ACCEPTANCE_2026-09-27.md` (later) records CAD-013 and SYS-001 as implemented
  with evidence, and CAD-009 as **ACCEPTED**.

The later document governs. This is recorded explicitly because a reader who finds the earlier file
first would otherwise conclude the opposite, and because the earlier file is the one that shows how
narrow the evidence was before the installed-build journey.

### What this revision does not do

- It does not upgrade any 2026-09-17 row. Engineering as a whole remains UNVERIFIED as a released
  product; there is still no installer, account or release.
- It does not claim Wave B has been executed. Only its first task (sketch-solver reconciliation) has
  a dated record, and that record documents kernel gaps as gaps.
- It does not turn a capability state into a page. Every wording above is bounded by the route
  allow-list rules in §Rules, and the site is checked against the prohibited phrases by
  `scripts/verify-static.mjs`.

Evidence for the website consequences of this section:
[ZYLFORGE_PRODUCT_TRUTH_UPDATE_2026-09-28.md](ZYLFORGE_PRODUCT_TRUTH_UPDATE_2026-09-28.md).

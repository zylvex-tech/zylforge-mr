# RC2 Real Media Capture — Shot List

**Deliverable:** Section 6 of the ZylForge Website RC2 Handover and Execution-Readiness Audit.
**Mode:** read-only audit. This is a capture plan, not a capture. No media was generated or acquired.

## Why this document exists

The media manifest records **zero** genuine captures across all four `REAL_*` classes. Every image on the site is generated concept art, generated editorial or a labelled placeholder. That is honest, but it means no product page can ever be promoted past `UNVERIFIED` or `PLANNED` until real artefacts exist.

This shot list specifies exactly what to capture, what each capture would prove, and what would make it unacceptable. Each shot names the claim-matrix row it unblocks.

## Field definitions

Every shot carries the same twelve fields:

| # | Field | Meaning |
|---|---|---|
| 1 | Shot ID | Stable identifier. |
| 2 | Product area | Owning area. |
| 3 | Subject | What is in frame. |
| 4 | Claim it unblocks | The claim-matrix row that cannot be promoted without this. |
| 5 | What it must prove | The specific assertion the artefact supports. |
| 6 | Capture method | How to record it. |
| 7 | Required state | Setup that must be true before recording. |
| 8 | Format | Container and pixel dimensions. |
| 9 | Duration | Length for time-based media; `—` for stills. |
| 10 | Provenance to record | Fields the manifest row must carry. |
| 11 | Acceptance criteria | What a reviewer must be able to see. |
| 12 | Prohibited use | What this artefact must never be cited for. |

## Global rules

- **No staged results.** A capture may only show what the software actually produced. Recreating a plausible screen by hand is fabrication, not a capture.
- **Version is part of the artefact.** Any capture without a visible or recorded build identifier is unusable.
- **No client material without written consent.** Redact or substitute non-confidential geometry.
- **No capture is evidence until its manifest row is reviewed.** A screenshot with no provenance row is an unregistered asset.
- **Concept art must not be relabelled as a capture.** Existing generated imagery stays classified as generated even after real captures arrive.

---

## 1. Engineering

### ENG-01 — Desktop workspace on a real requirement

| Field | Value |
|---|---|
| Shot ID | `ENG-01` |
| Product area | Engineering |
| Subject | The desktop application open on a real part with the feature tree, viewport and property panel visible in one frame. |
| Claim it unblocks | CLM-001 |
| What it must prove | The application launches, opens a real model and presents a coherent workspace. |
| Capture method | Full-window screen capture at native resolution; no crop of the chrome. |
| Required state | A release-candidate build, a non-confidential model, build identifier visible in the About dialog or title bar. |
| Format | PNG, 2560×1440 minimum. |
| Duration | — |
| Provenance to record | Build identifier, OS and version, capture date, operator, model origin, consent status. |
| Acceptance criteria | A reviewer can read the build number, see the model, and see that the window is the real application rather than a mockup. |
| Prohibited use | Must not be cited as evidence of accuracy, certification or production readiness. |

### ENG-02 — Geometry operation with an auditable result

| Field | Value |
|---|---|
| Shot ID | `ENG-02` |
| Product area | Engineering |
| Subject | A single named geometry operation (boolean, fillet, shell) shown before and after, with the operation's parameters visible. |
| Claim it unblocks | CLM-002 |
| What it must prove | A specific kernel operation executes and produces the stated result. |
| Capture method | Two stills plus one short recording of the operation running without cuts. |
| Required state | A model whose validity can be checked independently; operation log enabled. |
| Format | PNG 2560×1440; MP4 for the recording. |
| Duration | 20–40 s for the recording. |
| Provenance to record | Kernel version, operation name and parameters, input model hash, capture date. |
| Acceptance criteria | The result is visibly the consequence of the stated operation, and the operation did not require manual repair. |
| Prohibited use | Must not be generalised into a count of supported operations or a universal kernel claim. |

### ENG-03 — Drawing and BOM exported from the same model

| Field | Value |
|---|---|
| Shot ID | `ENG-03` |
| Product area | Engineering |
| Subject | The drawing sheet and the BOM/cut list generated from one model, shown side by side with the model. |
| Claim it unblocks | CLM-010 |
| What it must prove | Drawing and structured output derive from the same source and agree with it. |
| Capture method | Screenshot of the application plus the exported files opened in a neutral viewer. |
| Required state | A model with at least two distinct parts so the BOM has structure. |
| Format | PNG 2560×1440 plus the exported PDF and CSV. |
| Duration | — |
| Provenance to record | Build identifier, model hash, export settings, capture date. |
| Acceptance criteria | Quantities and dimensions in the output match the model, and the reviewer can trace each row back. |
| Prohibited use | Must not be presented as a delivered customer pack or as evidence of precision guarantees. |

### ENG-04 — Analysis run against a known benchmark

| Field | Value |
|---|---|
| Shot ID | `ENG-04` |
| Product area | Engineering |
| Subject | A solver run on a benchmark with a published analytical answer, showing mesh, boundary conditions and residual. |
| Claim it unblocks | CLM-003 |
| What it must prove | The solver produces a result whose error against a known answer is stated. |
| Capture method | Screenshot of the run configuration and result, plus the exported result file. |
| Required state | A benchmark with an independent reference value; solver log retained. |
| Format | PNG 2560×1440 plus the result file. |
| Duration | — |
| Provenance to record | Solver version, mesh statistics, element count, boundary conditions, reference value and source, elapsed time. |
| Acceptance criteria | The error against the reference is computed and stated, not implied. |
| Prohibited use | Must not be cited as an accuracy figure for other geometries, or as certification. |

### ENG-05 — CAM toolpath and machine output

| Field | Value |
|---|---|
| Shot ID | `ENG-05` |
| Product area | Engineering |
| Subject | A toolpath simulation next to the generated G-code and the machine or simulator it targets. |
| Claim it unblocks | CLM-004 |
| What it must prove | A specific process produces output for a named machine and survives simulation. |
| Capture method | Screen capture of the simulation plus the generated program opened in the target controller's viewer. |
| Required state | A named machine or simulator with a documented post-processor; collision checking enabled. |
| Format | PNG 2560×1440 plus the G-code file. |
| Duration | 30–60 s for the simulation recording. |
| Provenance to record | Post-processor name and version, machine model, simulation tool, capture date. |
| Acceptance criteria | No unresolved collisions, and the program is accepted by the target controller or simulator without manual editing. |
| Prohibited use | Must not be described as shop-floor proven for other machines or materials. |

### ENG-06 — Import and export round-trip with version stated

| Field | Value |
|---|---|
| Shot ID | `ENG-06` |
| Product area | Engineering |
| Subject | A model imported from and exported to a named format, with the before and after compared. |
| Claim it unblocks | CLM-005 |
| What it must prove | Support for a specific format at a specific version, with losses identified. |
| Capture method | Screenshot of import settings, the imported result, the export settings and the re-imported result. |
| Required state | A test model with features that stress the format (curved surfaces, assemblies, metadata). |
| Format | PNG 2560×1440 plus both files and their hashes. |
| Duration | — |
| Provenance to record | Format and schema version, import/export options, source file hash, capture date. |
| Acceptance criteria | Any geometry or metadata loss is identified and stated rather than omitted. |
| Prohibited use | Must never be generalised into a universal STEP/STL/IGES round-trip guarantee. |

### ENG-07 — Signed release artefact verification

| Field | Value |
|---|---|
| Shot ID | `ENG-07` |
| Product area | Engineering |
| Subject | The verification of a signed release artefact, showing the signature result and the artefact hash. |
| Claim it unblocks | CLM-007 |
| What it must prove | Cryptographic integrity checking works and is distinguishable from engineering validation. |
| Capture method | Terminal or application output of the verification command, plus the signed artefact listing. |
| Required state | A signed build artefact and the corresponding verification tooling. |
| Format | PNG 1920×1080 plus the command transcript as text. |
| Duration | — |
| Provenance to record | Signing key identifier, artefact hash, verification tool and version, capture date. |
| Acceptance criteria | The output distinguishes integrity from design approval explicitly. |
| Prohibited use | Must not be presented as certification of the engineering content. |

---

## 2. ZylCode

### ZC-01 — Project understanding on a real repository

| Field | Value |
|---|---|
| Shot ID | `ZC-01` |
| Product area | ZylCode |
| Subject | The understanding stage reading a real repository, showing structure, dependencies and the questions it identifies. |
| Claim it unblocks | CLM-011 |
| What it must prove | The tool inspects an unfamiliar codebase and produces a reviewable summary. |
| Capture method | Full-window screen capture plus the exported summary. |
| Required state | A real repository with a visible commit hash; the tool at a known build. |
| Format | PNG 2560×1440 plus the summary file. |
| Duration | — |
| Provenance to record | Tool build, repository URL and commit hash, capture date. |
| Acceptance criteria | The summary's claims can be checked against the repository, and errors are visible. |
| Prohibited use | Must not be cited as evidence of correctness or completeness of the analysis. |

### ZC-02 — A change with its verification output

| Field | Value |
|---|---|
| Shot ID | `ZC-02` |
| Product area | ZylCode |
| Subject | A proposed change shown with the diff, the checks performed and the stated uncertainty. |
| Claim it unblocks | CLM-011 |
| What it must prove | The workflow produces a reviewable change plus its verification record. |
| Capture method | Screen capture of the change, the test run and the evidence record. |
| Required state | A real task on a real repository, with tests that can fail. |
| Format | PNG 2560×1440 plus the transcript. |
| Duration | 45–90 s for the recording. |
| Provenance to record | Tool build, repository and commit, test command and output, capture date. |
| Acceptance criteria | The reviewer can see which checks ran, what they returned, and what remains uncertain. |
| Prohibited use | Must not be presented as proof that a change is correct or complete. |

### ZC-03 — Cross-platform CI run record

| Field | Value |
|---|---|
| Shot ID | `ZC-03` |
| Product area | ZylCode |
| Subject | An actual CI run on the platform the project uses, showing platform matrix and outcome. |
| Claim it unblocks | CLM-011 |
| What it must prove | The pipeline runs and its current status, replacing the owner-supplied statement that CI is failing. |
| Capture method | Screenshot of the CI provider's run page with URL and run identifier visible. |
| Required state | A run triggered from a known commit. |
| Format | PNG 1920×1080 plus the run URL and raw log. |
| Duration | — |
| Provenance to record | Provider, run identifier, commit, trigger time, result, capture date. |
| Acceptance criteria | The run is independently reachable and its result matches the screenshot. |
| Prohibited use | Must not be described as release readiness, regardless of outcome. |

---

## 3. Learn

### LN-01 — Android lesson on a physical device

| Field | Value |
|---|---|
| Shot ID | `LN-01` |
| Product area | Learn |
| Subject | The Android application running a real lesson on physical hardware, with the device visible. |
| Claim it unblocks | CLM-012 |
| What it must prove | The educational preview runs on a real device and its 3D viewport renders. |
| Capture method | Screen recording on the device plus a photograph showing the device and screen together. |
| Required state | A signed or debug build installed on a named device; developer options showing build info. |
| Format | MP4 plus JPEG 4000×3000 for the photograph. |
| Duration | 30–60 s. |
| Provenance to record | Device model, Android version, build identifier, app version, capture date. |
| Acceptance criteria | The device is identifiable and the rendered geometry is legible. |
| Prohibited use | Must not be described as kernel-validated engineering output or as a public release. |

### LN-02 — iOS build on simulator or device

| Field | Value |
|---|---|
| Shot ID | `LN-02` |
| Product area | Learn |
| Subject | The iOS application running, with the Xcode build or device context visible. |
| Claim it unblocks | CLM-017 |
| What it must prove | The iOS target builds and runs, replacing the current unverified state. |
| Capture method | Screen recording from the simulator or device, plus a screenshot of the build result. |
| Required state | A macOS host; the current source revision; signing configured if on device. |
| Format | MP4 plus PNG 1920×1080. |
| Duration | 30–60 s. |
| Provenance to record | macOS and Xcode version, source revision, scheme, target device, capture date. |
| Acceptance criteria | The build output and the running app are shown from the same session. |
| Prohibited use | Must not be presented as TestFlight or App Store availability. |

### LN-03 — Offline lesson playback with networking disabled

| Field | Value |
|---|---|
| Shot ID | `LN-03` |
| Product area | Learn |
| Subject | A bundled lesson playing with the device in airplane mode, with the connectivity state visible. |
| Claim it unblocks | CLM-016 |
| What it must prove | Bundled content plays without network access. |
| Capture method | Screen recording starting before airplane mode is enabled, so the transition is in frame. |
| Required state | Bundled lesson content present; the device's connectivity indicator visible. |
| Format | MP4. |
| Duration | 40–60 s. |
| Provenance to record | Device, build, content version, capture date. |
| Acceptance criteria | Airplane mode is visibly enabled for the whole playback period. |
| Prohibited use | Must not be extended to AI, authentication or billing paths. |

---

## 4. Services

### Demonstration-sample provision

An internally commissioned ZylForge demonstration Job Pack may be captured as `DEMONSTRATION_SAMPLE` when it uses a real reviewed project, contains no confidential client material and does not claim customer delivery, turnaround performance or general service availability.

A `DEMONSTRATION_SAMPLE` is classified under the audit vocabulary as `REAL_DOCUMENT_OUTPUT` for the document itself, because it is a genuine artefact produced by the real workflow — but it is **not** evidence of an external customer delivery. It unblocks no part of CLM-009 that concerns delivery, turnaround or availability. It may only be cited for what it is: a real document set produced internally from a real reviewed project.

A `DEMONSTRATION_SAMPLE` must not be used to satisfy `SV-01`, `SV-02` or `SV-03`, all of which require a completed, delivered job with client consent.

### SV-01 — A completed Job Pack document set

| Field | Value |
|---|---|
| Shot ID | `SV-01` |
| Product area | Services |
| Subject | The full set of documents delivered for one real job, laid out together. |
| Claim it unblocks | CLM-009 |
| What it must prove | The service produces a defined document family for a real scope. |
| Capture method | Photograph of the printed set and PDFs of the actual files. |
| Required state | A completed, delivered job with the client's written consent to publish. |
| Format | JPEG 4000×3000 plus the PDF set. |
| Duration | — |
| Provenance to record | Job reference, scope summary, delivery date, consent record, operator. |
| Acceptance criteria | The document family matches the published contents list, with nothing added. |
| Prohibited use | Must not be cited as a turnaround-time guarantee or as a fixed price. |

### SV-02 — Physical part photographed against its drawing

| Field | Value |
|---|---|
| Shot ID | `SV-02` |
| Product area | Services |
| Subject | The manufactured part beside the drawing it was made from, with a scale reference. |
| Claim it unblocks | CLM-009 |
| What it must prove | A documented design became a physical part. |
| Capture method | Photograph under even lighting with a scale bar or rule in frame. |
| Required state | The part and its released drawing; client consent. |
| Format | JPEG 4000×3000. |
| Duration | — |
| Provenance to record | Job reference, material, process, drawing revision, capture date, consent. |
| Acceptance criteria | The drawing revision in frame matches the drawing file supplied. |
| Prohibited use | Must not be presented as aerospace, flight or certified hardware (CLM-025). |

### SV-03 — The fabrication process actually performed

| Field | Value |
|---|---|
| Shot ID | `SV-03` |
| Product area | Services |
| Subject | The real process — machining, welding, inspection — on the job referenced in SV-01. |
| Claim it unblocks | CLM-009 |
| What it must prove | Human-delivered work was performed, not simulated. |
| Capture method | Photograph or short recording taken during the job. |
| Required state | The job in progress; consent secured before capture. |
| Format | JPEG 4000×3000 or MP4. |
| Duration | 20–40 s if recorded. |
| Provenance to record | Job reference, process, machine, operator, date, consent. |
| Acceptance criteria | The process is identifiable and consistent with the delivered documents. |
| Prohibited use | Must not imply capacity, throughput or standards certification. |

---

## 5. AERI

> AERI has **no claim-matrix row**. CLM-001 to CLM-028 do not cover it. Any AERI capture therefore unblocks no existing claim and cannot promote anything until a row is created. This is itself a finding for the executive report.

### AE-01 — A real workshop session

| Field | Value |
|---|---|
| Shot ID | `AE-01` |
| Product area | AERI |
| Subject | A real learning or workshop session with participants. |
| Claim it unblocks | None — requires a new claim row first. |
| What it must prove | The programme has run with real participants. |
| Capture method | Photograph with written consent from every identifiable person, or guardian where required. |
| Required state | A completed session; consent forms signed; safeguarding review passed. |
| Format | JPEG 4000×3000. |
| Duration | — |
| Provenance to record | Session date, venue category, participant count, consent record, safeguarding approver. |
| Acceptance criteria | Consent is documented for every identifiable individual. |
| Prohibited use | Must not be used to imply scale, funding or institutional partnership. |

### AE-02 — An institutional programme record

| Field | Value |
|---|---|
| Shot ID | `AE-02` |
| Product area | AERI |
| Subject | Documentation of an actual institutional engagement — agreement, schedule or session record. |
| Claim it unblocks | None — requires a new claim row first. |
| What it must prove | An institution engaged with the programme. |
| Capture method | Photograph or scan of the record with the counterparty's consent. |
| Required state | A signed engagement; consent to publish. |
| Format | JPEG 4000×3000 or PDF. |
| Duration | — |
| Provenance to record | Institution type (not name unless consented), agreement date, scope, consent. |
| Acceptance criteria | The record is real, dated and traceable. |
| Prohibited use | Must not be cited as endorsement or as a campus-wide deployment. |

### AE-03 — An impact record with a stated denominator

| Field | Value |
|---|---|
| Shot ID | `AE-03` |
| Product area | AERI |
| Subject | A measured outcome with its period, method, denominator and source. |
| Claim it unblocks | None — requires a new claim row first. |
| What it must prove | An outcome figure that can be checked. |
| Capture method | Export of the underlying participation or outcome data, with the summary sheet. |
| Required state | A defined period; a method agreed in advance; raw records retained. |
| Format | PNG 1920×1080 plus CSV. |
| Duration | — |
| Provenance to record | Period, method, denominator, source system, compiler, review date. |
| Acceptance criteria | The denominator is stated and the figure reconciles to the raw records. |
| Prohibited use | Must not be published as a placement rate, sponsorship total or funding figure. |

---

## 6. Platform

> Platform likewise has **no claim-matrix row**. It is a reserved direction.

### PF-01 — A real MCP or local API session

| Field | Value |
|---|---|
| Shot ID | `PF-01` |
| Product area | Platform |
| Subject | A real client connecting to the local service, showing the request and the response. |
| Claim it unblocks | None — requires a new claim row first. |
| What it must prove | The service exists and answers a documented contract. |
| Capture method | Terminal transcript or client screenshot with the service log alongside. |
| Required state | A built service, a documented contract, a client under the operator's control. |
| Format | PNG 1920×1080 plus the transcript. |
| Duration | — |
| Provenance to record | Service version, contract revision, client, transport, capture date. |
| Acceptance criteria | The response conforms to the documented schema. |
| Prohibited use | Must not be described as a publicly available integration. |

### PF-02 — A daemon or IPC trace

| Field | Value |
|---|---|
| Shot ID | `PF-02` |
| Product area | Platform |
| Subject | An inter-process trace showing two components exchanging a message. |
| Claim it unblocks | None — requires a new claim row first. |
| What it must prove | The internal transport works as documented. |
| Capture method | Trace output from the running system. |
| Required state | Instrumentation enabled on a development build. |
| Format | PNG 1920×1080 plus the raw trace. |
| Duration | — |
| Provenance to record | Build, component versions, transport, capture date. |
| Acceptance criteria | Both endpoints are identifiable in the trace. |
| Prohibited use | Must not be presented as a security or isolation guarantee. |

---

## 7. Brand

### BR-01 — Production-approved logo artwork

| Field | Value |
|---|---|
| Shot ID | `BR-01` |
| Product area | Brand |
| Subject | The final logo artwork in every required variant, at production quality. |
| Claim it unblocks | ID-001 to ID-006 |
| What it must prove | The mark is approved for production and its trademark position is checked. |
| Capture method | Export of the master artwork files, not a screenshot. |
| Required state | Production approval granted; trademark search completed; gradients and live-font dependencies resolved. |
| Format | SVG plus PNG at 1×, 2×, 3×. |
| Duration | — |
| Provenance to record | Approval owner and date, trademark search reference, artwork revision. |
| Acceptance criteria | Approval and trademark status are recorded as facts, not assumptions. |
| Prohibited use | Must not be described as registered until registration is granted. |

### BR-02 — A real team or workplace photograph

| Field | Value |
|---|---|
| Shot ID | `BR-02` |
| Product area | Brand |
| Subject | The actual team or workplace behind the company. |
| Claim it unblocks | ID-005 |
| What it must prove | The "Engineered in Nigeria. Built for the world." positioning is grounded in a real place. |
| Capture method | Photograph with consent from everyone identifiable. |
| Required state | Consent secured; no client material visible. |
| Format | JPEG 4000×3000. |
| Duration | — |
| Provenance to record | Location category, date, consent record, photographer. |
| Acceptance criteria | The scene is genuine and no confidential material is in frame. |
| Prohibited use | Must not be used to imply headcount or capability scale. |

---

## 8. Website

### WB-01 — Refreshed browser check evidence at a named commit

| Field | Value |
|---|---|
| Shot ID | `WB-01` |
| Product area | Website |
| Subject | A fresh run of the browser verification suite at the commit being handed over. |
| Claim it unblocks | CLM-026 |
| What it must prove | The site renders correctly across viewports and themes at a stated revision. |
| Capture method | Run `npm run test:browser` and retain the generated JSON and screenshots. |
| Required state | A clean build from a committed revision; the static server running. |
| Format | PNG plus the JSON check record. |
| Duration | — |
| Provenance to record | Commit SHA, build command, Node and browser versions, run date. |
| Acceptance criteria | The recorded commit matches the handed-over commit. |
| Prohibited use | Must not be presented as product runtime verification. |

### WB-02 — Assistive-technology review record

| Field | Value |
|---|---|
| Shot ID | `WB-02` |
| Product area | Website |
| Subject | A screen-reader walkthrough of the key journeys. |
| Claim it unblocks | CLM-026 |
| What it must prove | Keyboard and screen-reader operation, beyond the automated checks. |
| Capture method | Screen recording with the screen reader's speech audible. |
| Required state | A named screen reader and browser combination; a defined task list. |
| Format | MP4. |
| Duration | 3–8 minutes per journey. |
| Provenance to record | Screen reader and version, browser, OS, task list, reviewer, date. |
| Acceptance criteria | Every task is completed without a mouse, and any failure is recorded rather than edited out. |
| Prohibited use | Must not be presented as WCAG conformance. |

---

## Summary

| Product area | Shots | Existing genuine captures |
|---|---|---|
| Engineering | 7 | 0 |
| ZylCode | 3 | 0 |
| Learn | 3 | 0 |
| Services | 3 | 0 |
| AERI | 3 | 0 |
| Platform | 2 | 0 |
| Brand | 2 | 0 |
| Website | 2 | 0 |
| **Total** | **25** | **0** |

Every shot above is currently unshot. Until at least the `REAL_PRODUCT_CAPTURE` and `REAL_DOCUMENT_OUTPUT` shots exist, no product or service page can be promoted beyond its present status, and the website's own limitation wording remains the correct public position.

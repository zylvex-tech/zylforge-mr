# ZylForge Android — Real-Device Acceptance Test Checklist

**Date:** 2026-09-10
**Apk:** `app-release.apk` (versionCode 1, versionName "1.0")
**Sha-256:** `6120fc25e4312b7a530f9b3ba44fa1aa9b28eb2ded786bbb8d0e5be8df96442f`
**Package:** `com.zylvex.zylforgetutorial`

> This checklist must be completed on a **physical Android device** (not an emulator) before the application can be considered for distribution. The emulator verification below confirms functional correctness; physical-device testing confirms real-world behavior.

---

## Pre-Install

- [ ] Download APK to device (via USB, email, or file transfer)
- [ ] Verify SHA-256 hash matches: `6120fc25...df96442f`
- [ ] Enable "Install from unknown sources" if not using Play Store

## Install & Launch

- [ ] Install completes without errors
- [ ] App icon appears in launcher with correct ZylForge branding
- [ ] First launch shows Welcome screen with glowing icon animation
- [ ] No crash on first launch (Koin dependency injection resolves correctly)
- [ ] Splash screen transitions smoothly to Welcome screen

## Welcome Screen

- [ ] Glowing cube icon animation plays continuously
- [ ] Grid background renders correctly
- [ ] "Start Tutorial" button is visible and tappable
- [ ] Tapping "Start Tutorial" navigates to Tutorial Steps screen

## Tutorial Steps (8 steps)

- [ ] First step ("Geometry Basics") displays with description text
- [ ] Dot indicators show current position (1 of 8)
- [ ] Progress bar fills proportionally
- [ ] Next arrow (→) advances to step 2
- [ ] Previous arrow (←) returns to step 1
- [ ] "Learn more" TextButton is visible on each step
- [ ] All 8 steps are navigable: Geometry Basics, Topology, Watertightness, Boolean Operations, Modifying Features, Materials Science, Transform Operations, Healing & Repair
- [ ] Step transitions animate smoothly (AnimatedContent)
- [ ] Tutorial progress persists after app restart (DataStore)

## Bottom Navigation

- [ ] Four tabs visible: Features, Modelling, Materials, Settings
- [ ] Tab icons render correctly
- [ ] Selecting each tab navigates to the correct screen
- [ ] Active tab is highlighted with teal accent
- [ ] Navigation state persists across tab switches

## Modelling Playground

- [ ] "Modelling Playground" header displays
- [ ] "23 operations — 6 geometry, 17 educational preview" subtitle displays
- [ ] Three.js viewport renders in WebView card
- [ ] Default operation (Extrude) shows geometry
- [ ] Auto-rotation toggle works (pauses/resumes spin)
- [ ] Depth +/- controls adjust geometry parameter
- [ ] All 23 operation chips are scrollable and selectable:
  - Create: Extrude, Revolve, Loft, Sweep
  - Primitive: Box, Cylinder, Sphere, Cone, Torus
  - Boolean: Union, Subtract, Intersect
  - Modify: Fillet, Chamfer, Shell, Draft, Mirror, Pattern
  - Transform: Scale, Rotate, Offset
  - Heal: Sew, Clean
- [ ] Selecting a chip updates the viewport geometry
- [ ] Operation name label overlays on viewport
- [ ] **Classification badge** displays below operation name: "Geometry preview" for GEOMETRY ops, "Educational preview" for SIMULATION ops
- [ ] **Simulation chips show asterisk** (e.g., "Revolve *", "Loft *") — geometry chips have no asterisk
- [ ] **Simulation chips are visually dimmed** (lower opacity container and label)
- [ ] **Educational preview disclosure card** appears when a SIMULATION operation is selected:
  - Card text: "Educational preview — this visualisation demonstrates the concept of [Op]. Actual geometry operations are performed by the ZylForge engineering kernel."
  - Card uses yellow/amber styling with info icon
- [ ] **Disclosure card does NOT appear** when a GEOMETRY operation is selected (Extrude, Box, Cylinder, Sphere, Cone, Torus)
- [ ] **Legend** at bottom of operation list: "* = educational preview (visual concept only)"

### Geometry Classification (verified from source + emulator)

| Category | Operations | Classification | Visual Treatment |
|----------|-----------|---------------|-----------------|
| Create | Extrude | **GEOMETRY** | Full opacity, no asterisk |
| Primitive | Box, Cylinder, Sphere, Cone, Torus | **GEOMETRY** | Full opacity, no asterisk |
| Create | Revolve, Loft, Sweep | SIMULATION | Dimmed, asterisk, disclosure card |
| Boolean | Union, Subtract, Intersect | SIMULATION | Dimmed, asterisk, disclosure card |
| Modify | Fillet, Chamfer, Shell, Draft, Mirror, Pattern | SIMULATION | Dimmed, asterisk, disclosure card |
| Transform | Scale, Rotate, Offset | SIMULATION | Dimmed, asterisk, disclosure card |
| Heal | Sew, Clean | SIMULATION | Dimmed, asterisk, disclosure card |

**Summary:** 6 geometry, 17 educational preview out of 23 operations.

## Materials Library

- [ ] "Materials Library" header displays
- [ ] "15 materials — search by name or category" subtitle displays
- [ ] Search field with placeholder "Search materials…" is visible
- [ ] All 15 materials render with colored swatches:
  - Structural Steel, Stainless Steel 316L, Aluminum 6061-T6, Aluminum 7075-T6, Titanium Ti-6Al-4V, Titanium CP Grade 2, Copper C11000, Bronze C93200, Brass C36000, Nickel Inconel 718, Magnesium AZ31B, Zinc Zamak 5, Carbon Fiber CFRP, Fiberglass GFRP, PEEK
- [ ] Each material card shows: category badge, density (ρ), yield strength (σy), Young's modulus (E)
- [ ] Search filters correctly (test: "Titan" shows only Titanium materials)
- [ ] Search works by both name and category
- [ ] Material list scrolls smoothly (LazyColumn)

## Settings

- [ ] Theme selector chips (System / Light / Dark) work
- [ ] Light theme applies correctly across all screens
- [ ] Dark theme applies correctly across all screens
- [ ] System theme follows device setting
- [ ] Sovereign mode toggle is present (default: off)
- [ ] Sovereign mode toggle changes state
- [ ] "Generate HMAC" button produces hex signature
- [ ] "Institution Governance" button navigates to Institution screen
- [ ] "Reset tutorial progress" button resets to step 0

## Institution Governance

- [ ] "Institution Governance" header displays
- [ ] HMAC audit chain demo loads
- [ ] "Add entry" button appends audit entry
- [ ] "Simulate tamper" button modifies chain
- [ ] "Heal chain" button repairs chain
- [ ] Audit report shows integrity status

## Help Screen

- [ ] "Help & Documentation" header displays
- [ ] Four help topics listed: Geometry Basics, Topology, Watertightness, Getting Started
- [ ] Tapping a topic loads Markdown content
- [ ] Markdown renders correctly (headings, bullets, bold, code blocks)
- [ ] Back navigation returns to topic list

## Theme & Visual

- [ ] Dark theme uses correct ZfTeal (#00D4C8) accent
- [ ] Light theme uses correct ZfTeal accent
- [ ] Text contrast is readable on all screens
- [ ] Material cards have proper spacing and padding
- [ ] Filter chips highlight correctly when selected
- [ ] No overlapping UI elements
- [ ] Touch targets are ≥ 48dp

## Persistence (after process death)

- [ ] Kill app from recent apps, relaunch — tutorial progress preserved
- [ ] Theme selection persists across restarts
- [ ] Sovereign mode toggle state persists
- [ ] Institution "demo opened" flag persists

## Security

- [ ] No network traffic observed (airplane mode test)
- [ ] WebView loads local assets only (no remote URLs)
- [ ] EgressGuard blocks requests when sovereign mode is off
- [ ] Signing key is NOT in the APK (inspect with `unzip -l`)
- [ ] No hardcoded credentials in source (only demo HMAC secret)

## Known Limitations (documented)

- This is a **tutorial/demo** app, not the full ZylForge desktop application
- The modelling playground uses **educational previews** for 17 of 23 operations (clearly labelled with asterisks and disclosure cards)
- Boolean operations (Union/Subtract/Intersect) use vertex merging, not real CSG
- Modify operations (Fillet/Chamfer/Shell/Draft/Mirror/Pattern) render plain boxes
- No persistent geometry storage — operations are visual-only previews
- No integration with ZylForge desktop kernel (Rust/cadrum)
- INTERNET permission is declared but no network code exists

---

**Owner signature:** _________________ **Date:** _________

**Verdict:** ☐ PASS — ready for limited distribution | ☐ FAIL — issues found (see notes)

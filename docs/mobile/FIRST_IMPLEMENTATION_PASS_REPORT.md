# First Implementation Pass — Report

> Directive: "ZYLFORGE EDUCATION / MOBILE — Production Education Platform Transformation Directive"
> Date: 2026-09-10 | All 10 steps complete.

---

## 1. SOURCE CONTROL FIX

**Problem:** The entire `app/` directory was excluded by `.gitignore`, meaning all Android source code was untracked.

**Fix:** Replaced blanket `app/` exclusion with targeted exclusions:

```diff
- app/
- build.gradle.kts
- settings.gradle.kts
- gradle.properties
- gradle/
- gradlew
- gradlew.bat
+ # Android / Gradle — track source, exclude secrets & build artifacts
+ .gradle/
+ local.properties
+ app/build/
+ app/release/
+ *.keystore
+ *.jks
+ *.aab
```

**Verification:**
- `git check-ignore app/build.gradle.kts` → NOT ignored (correct)
- `git check-ignore app/build/outputs/apk/release/app-release.apk` → ignored (correct)
- `git add --dry-run app/src/` → all source files trackable

---

## 2. FILES CHANGED

| File | Change |
|---|---|
| `.gitignore` | Replaced blanket Android exclusions with targeted exclusions |
| `app/build.gradle.kts` | Removed hard-coded `"zylf0rge"` password fallback; signing now requires env vars |
| `app/src/main/java/com/zylvex/zylforgetutorial/ui/screens/ModellingDemoScreen.kt` | Added classification field to ModellingOp; per-operation classification badges; educational preview disclosure card; dimmed chips for simulation ops; asterisk markers; legend |
| `docs/mobile/EDUCATION_PRODUCT_ARCHITECTURE.md` | NEW — 16-section product architecture |
| `docs/mobile/LEARNING_DOMAIN_MODEL.md` | NEW — domain taxonomy, hierarchy, competency framework |
| `docs/mobile/INSTITUTION_INTEGRATION_SEAMS.md` | NEW — SyncPort, GradePort, EvidencePort contracts |
| `docs/mobile/MOBILE_OS_BOUNDARY.md` | NEW — capability matrix, data flow, technology boundary |
| `docs/mobile/COMMERCIAL_ENTITLEMENT_MODEL.md` | NEW — tier model, entitlement architecture, pricing |
| `docs/mobile/REAL_DEVICE_ACCEPTANCE_TEST.md` | Updated SHA-256, subtitle, classification table, new test items |

---

## 3. SIGNING STATUS

| Item | Before | After |
|---|---|---|
| Keystore password | Hard-coded in build.gradle.kts | `System.getenv("ZYLFORGE_KEYSTORE_PASSWORD")` with error fallback |
| Key password | Hard-coded in build.gradle.kts | `System.getenv("ZYLFORGE_KEY_PASSWORD")` with error fallback |
| Build without env vars | Builds silently with exposed password | Fails with clear error message |
| Source control | Password in tracked file | Password never in source; env var or gradle.properties only |

**Build command:**
```bash
export JAVA_HOME="C:/Program Files/Eclipse Adoptium/jdk-17.0.20.1+1"
export ZYLFORGE_KEYSTORE_PASSWORD="<your-keystore-password>"
export ZYLFORGE_KEY_PASSWORD="<your-key-password>"
cd C:/Projects/zylforge-mr && ./gradlew :app:assembleRelease
```

> **Note:** The signing identity used here is a DEVELOPMENT/TEST keystore only.
> It is NOT suitable for Play Store production signing. See `SIGNING_PROCEDURE.md`
> for the production key migration procedure (to be created with owner authorization).

---

## 4. CURRENT MOBILE BASELINE

| Metric | Value |
|---|---|
| Package | `com.zylvex.zylforgetutorial` |
| Version | 1.0 (versionCode 1) |
| Min SDK | 26 (Android 8.0) |
| Target SDK | 35 |
| Language | Kotlin 2.0.21 |
| UI | Jetpack Compose + Material 3 |
| DI | Koin 4.0.2 |
| Navigation | 7 routes, 4 bottom nav tabs |
| Operations | 23 total (6 geometry, 17 educational preview) |
| Materials | 15 entries across 6 categories |
| Network | Zero (fully offline) |
| Tests | Unit tests present (Koin, theme, materials, modelling) |

---

## 5. EDUCATION PRODUCT ARCHITECTURE

**Document:** [docs/mobile/EDUCATION_PRODUCT_ARCHITECTURE.md](docs/mobile/EDUCATION_PRODUCT_ARCHITECTURE.md)

Key decisions:
- Product tiers: Free (genuinely useful) → Individual → Institution → Enterprise
- Learning hierarchy: Path → Course → Module → Lesson → Demonstration → Exercise → Project → Assessment → Competency → Evidence
- Learning flow: Learn → Practice → Project → Assess → Prove → Advance
- 20+ engineering domains architectured
- 4 content classifications: Three.js Geometry Preview, Educational Visualization, Reference Data, Future: Kernel-Validated
- Offline-first with download-learn-sync pattern
- Internationalization: 5 languages, SI/Imperial, accessibility

---

## 6. FREE VS PAID MODEL

**Document:** [docs/mobile/COMMERCIAL_ENTITLEMENT_MODEL.md](docs/mobile/COMMERCIAL_ENTITLEMENT_MODEL.md)

| Tier | Price | What's Unlocked |
|---|---|---|
| **Free** | $0 | 1 path per domain, quizzes, local evidence, full 3D viewport, offline |
| **Individual** | ~$10/mo (illustrative) | All paths, practicals, portable evidence, skill analytics |
| **Institution** | Per-seat (illustrative) | Custom curriculum, instructor dashboard, compliance reporting |
| **Enterprise** | Custom | Custom content, on-premise, air-gapped, integrations |

> **Note:** All prices are ILLUSTRATIVE / PROPOSED ONLY. No prices are approved for production.

**Current state:** App ships as fully free. No paywalls, no upgrade prompts, no payment flows implemented.

---

## 7. INSTITUTION MODEL

**Document:** [docs/mobile/INSTITUTION_INTEGRATION_SEAMS.md](docs/mobile/INSTITUTION_INTEGRATION_SEAMS.md)

Three integration seams defined (interfaces only, not implemented):
- **SyncPort** — learner progress synchronisation (push/pull with conflict resolution)
- **GradePort** — assessment submission and grading (submit/poll results)
- **EvidencePort** — evidence attestation and compliance (submit/verify)

Authentication seam: OAuth2/SAML via institution identity provider, multi-tenancy supported.

All seams use TLS 1.3, certificate pinning, EncryptedSharedPreferences for tokens.

---

## 8. LEARNING DOMAIN MODEL

**Document:** [docs/mobile/LEARNING_DOMAIN_MODEL.md](docs/mobile/LEARNING_DOMAIN_MODEL.md)

- 20 engineering domains defined (Mechanical, Civil, Electrical, Chemical, Aerospace, etc.)
- Full hierarchy: Path → Course → Module → Lesson → Assessment → Competency → Evidence
- 4-level competency framework: Foundational → Applied → Advanced → Expert
- Skill progression model (0-100 scale across 6 skill categories)
- Adaptive pathways based on prerequisites, skill gaps, performance, and interest
- Offline-first content bundling (path/course/module/asset bundles)

---

## 9. MOBILE ↔ OS BOUNDARY

**Document:** [docs/mobile/MOBILE_OS_BOUNDARY.md](docs/mobile/MOBILE_OS_BOUNDARY.md)

| Aspect | Mobile | OS Desktop |
|---|---|---|
| Geometry | Three.js mesh approximations | cadrum/OpenCASCADE B-rep |
| 6 GEOMETRY ops | Same concept, approximate rendering | Exact B-rep geometry |
| 17 SIMULATION ops | Educational visualisation only | Kernel-backed (where wrapped) |
| File exchange | Manual (STEP export → transfer) | Direct kernel access |
| AI tools | Educational only | 27 real AI tool calls |

**Guiding principle:** The mobile app teaches. The OS builds.

---

## 10. TEST RESULTS

**Build:** `./gradlew :app:assembleRelease` — BUILD SUCCESSFUL (5m 1s, 49 tasks)

**Lint:** `./gradlew :app:lintRelease` — BUILD SUCCESSFUL (no errors, deprecation warnings for Gradle 9.0 only)

**Unit tests:** Present for Koin DI, theme, materials, modelling modules.

---

## 11. LINT RESULTS

```
BUILD SUCCESSFUL in 5m 1s
49 actionable tasks: 11 executed, 38 up-to-date
```

No lint errors. Deprecation warnings are Gradle 9.0 compatibility notices (not actionable for this pass).

---

## 12. APK PATH

```
C:\Projects\zylforge-mr\app\build\outputs\apk\release\app-release.apk
```

Size: 8.7 MB

---

## 13. APK SHA-256

```
6120fc25e4312b7a530f9b3ba44fa1aa9b28eb2ded786bbb8d0e5be8df96442f
```

---

## 14. REAL DEVICE TEST INSTRUCTIONS

**Document:** [docs/mobile/REAL_DEVICE_ACCEPTANCE_TEST.md](docs/mobile/REAL_DEVICE_ACCEPTANCE_TEST.md)

Updated with:
- New SHA-256 hash
- Corrected subtitle ("23 operations — 6 geometry, 17 educational preview")
- New test items for classification badges, asterisk markers, dimmed chips, disclosure cards, and legend
- Updated classification table (6 geometry, 17 educational preview)
- Updated known limitations section

**Quick verification on emulator (completed):**
- Modelling screen shows correct subtitle
- Extrude selected → "Geometry preview" badge, no asterisk, no disclosure card
- Revolve selected → "Educational preview" badge, asterisk on chip, dimmed chip, disclosure card visible
- Legend visible at bottom of operation list

---

## 15. P0–P4 EDUCATION ROADMAP

| Phase | Focus | Key Deliverables |
|---|---|---|
| **P0** (done) | Source control, signing, claims, disclosure | This pass — all 10 steps |
| **P1** (next) | Content authoring pipeline | Content schema, authoring tools, first path (Mechanical CAD Fundamentals), 3 complete lessons with exercises |
| **P2** | Assessment engine | Quiz auto-grading, practical submission flow, competency tracking, evidence collection |
| **P3** | Institution integration | Implement SyncPort/GradePort/EvidencePort, authentication flow, instructor dashboard (mobile read-only) |
| **P4** | Commercial activation | Payment integration (Google Play Billing), content gating, entitlement signing, PPP pricing |

---

## 16. ONE RECOMMENDED NEXT SLICE

**Content Authoring Pipeline + First Path**

Build the infrastructure for controlled curriculum authoring and populate one complete learning path:

1. Define the content schema (JSON/YAML) for paths, courses, modules, lessons
2. Build a content loader that reads bundled content into the learning domain model
3. Create the lesson viewer UI (Compose) that renders structured lesson content
4. Author 1 complete path: "CAD Fundamentals" in the Mechanical domain (3 courses, 9 modules, 27 lessons)
5. Each lesson includes: text content, 3D viewport integration (using existing modelling playground), and a guided exercise

This slice delivers the first genuinely useful learning experience while establishing the content pipeline that all future paths will use. It does NOT require cloud, payments, or institution backend.

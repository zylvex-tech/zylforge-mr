# CROSS-PLATFORM MATRIX

| Field | Value |
|---|---|
| **Date** | 2026-09-20 |
| **Status** | Evidence-based assessment of each platform |

---

## 1. PLATFORM STATUS MATRIX

| Platform | Status | Code Exists | Compiled | Installed | Runtime Verified | Notes |
|---|---|---|---|---|---|---|
| **Windows** | 🟢 PRIMARY | ✅ | ✅ | ✅ | ✅ | Tauri desktop app. OCCT vendor ships win64/vc14. |
| **macOS** | 🟠 CODE EXISTS | ✅ | ❌ | ❌ | ❌ | iOS app has SwiftUI code. `.xcodeproj` not generated. Cannot verify on Windows. |
| **Linux** | 🔴 NOT SUPPORTED | ❌ | ❌ | ❌ | ❌ | CI cannot compile (no Linux OCCT binaries). Would need Linux OCCT vendor. |
| **Android** | 🟠 CODE EXISTS | ✅ | ❌ | ❌ | ❌ | 61 `.kt` files, Compose, Firebase. Package: `com.zylvex.zylforgetutorial` — education app, not engineering OS. |
| **iOS** | 🟠 CODE EXISTS | ✅ | ❌ | ❌ | ❌ | 71 `.swift`, SceneKit, SwiftData. Untracked, never compiled. |
| **Web** | 🟡 STUB | ✅ | ✅ | ✅ | ❌ | React SPA with 12 routes. Marketing site only; no CAD/engineering in browser. |
| **Cloud** | 🔴 ABSENT | ❌ | ❌ | ❌ | ❌ | No backend service. Roadmap only. |

---

## 2. WINDOWS (PRIMARY)

### Evidence
- **Build:** `cargo check --workspace` passes (warnings only)
- **Install:** NSIS installer produced and verified (2026-08-26)
- **Launch:** App launches and responds
- **Core workflow:** STEP import → geometry modification → STEP export → materials → documentation
- **AI:** Provider registry works, real HTTP transport, streaming chat
- **Security:** Ed25519 certificates, HMAC approval tokens, credential boundary

### Gaps
- FEA mesh is box-only
- CAM disconnected from CAD
- Sync panel references non-existent IPC commands
- No native Save As dialogs
- Cargo test suite times out

### Required for Month-End Demo
1. ✅ Launch → create/open project
2. ✅ Create/import geometry
3. ✅ Modify geometry
4. ✅ Save → reopen
5. ✅ Materials
6. ✅ Export (STEP)
7. 🟡 Real documentation/help (exists but content not audited)
8. 🟡 Real screenshot/video (media files exist in `media/REAL_PRODUCT/`)

---

## 3. macOS

### Evidence
- iOS app has 71 `.swift` files with SceneKit and SwiftData
- XcodeGen `project.yml` exists but `.xcodeproj` not generated
- 6 test files exist
- Never compiled on macOS

### Gaps
- Cannot verify on Windows
- `.xcodeproj` not generated
- Never built or tested
- Different product framing (education app)

### Required for Month-End
- Build on macOS
- Verify core workflow
- Clarify product identity (education app vs engineering OS)

---

## 4. LINUX

### Evidence
- OCCT vendor ships only `win64/vc14` binaries
- CI `ci.yml` runs on `ubuntu-latest` but can never compile
- No Linux OCCT binaries in vendor

### Gaps
- No Linux OCCT vendor binaries
- CI pipeline broken
- Cannot compile on Linux

### Required for Month-End
- Vendor Linux OCCT binaries OR
- Remove Linux CI job OR
- Document Linux as unsupported

---

## 5. ANDROID

### Evidence
- 61 `.kt` files with Compose, Firebase, billing
- Package: `com.zylvex.zylforgetutorial` v1.1.0
- Gradle build system
- Different org, "tutorial" framing

### Gaps
- Different product identity (education app, not engineering OS)
- Never built or installed
- No CAD kernel integration
- No shared codebase with desktop

### Required for Month-End
- Clarify product identity
- Build and verify
- Decide: education app or engineering OS?

---

## 6. iOS

### Evidence
- 71 `.swift` files with SceneKit, SwiftData
- XcodeGen `project.yml`
- 6 test files
- Untracked (new work)

### Gaps
- Never compiled
- `.xcodeproj` not generated
- Cannot verify on Windows
- No CAD kernel integration

### Required for Month-End
- Build on macOS
- Verify core workflow
- Clarify product identity

---

## 7. WEB

### Evidence
- React SPA with 12 routes
- HashRouter with SiteLayout
- Theme system (6 themes)
- Reveal-on-scroll animations
- Skip-to-content accessibility
- Theme persistence in localStorage

### Gaps
- Marketing site only; no CAD/engineering in browser
- Pages are minimal implementations
- No real product content
- No documentation/help content
- No product screenshots/video

### Required for Month-End
- Real product screenshots/video
- Real documentation/help content
- Honest status labels
- Remove or gate non-functional claims

---

## 8. CLOUD

### Evidence
- Zero code. Zero backend. Zero API.

### Gaps
- Everything. No hosted service exists.

### Required for Month-End
- Nothing. Cloud is a future roadmap item.
- Do not claim cloud capabilities until backend exists.

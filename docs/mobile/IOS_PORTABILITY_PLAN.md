# ZylForge Education — iOS Portability Plan

> How the Android education platform can become a cross-platform product.
> Status: Planning (no iOS implementation started). Date: 2026-09-10.

---

## 1. Goal

ONE ZylForge Education product with:
- Android client (current)
- Future iOS client
- Future Web client

All sharing **platform contracts and content formats**, not code.

---

## 2. What Must Be Platform-Independent

These components must NOT be tied to Android:

### 2.1 Content Schema

The content schema (`ContentSchema.kt`) defines the learning hierarchy:
- LearningPath, Course, Module, Lesson, Section, Question, Assessment, Competency

**Portability:** These are pure Kotlin data classes with no Android dependencies. They can be:
- Used directly with Kotlin Multiplatform (KMP)
- Converted to a shared module (commonMain)
- Serialized as JSON (platform-independent format)

### 2.2 Content Files

All content is JSON in `assets/education/`:
- `path.json`, `courses.json`, `modules.json`, `lessons/*.json`
- `assessments.json`, `competencies.json`

**Portability:** JSON is universal. Any platform can read these files.

### 2.3 Content Validation

`ContentValidator.kt` validates content packages:
- Duplicate IDs, broken references, missing fields, invalid hierarchy, unknown operations

**Portability:** Pure Kotlin logic, no Android dependencies. Can be shared via KMP.

### 2.4 Domain Models

All domain models in `domain/education/`:
- ContentSchema.kt, ContentValidator.kt

**Portability:** No Android imports. These are pure Kotlin.

### 2.5 Business Rules

- Progress tracking logic
- Assessment grading logic (automatic)
- Competency matching logic

**Portability:** Must be implemented as pure Kotlin, not tied to Android lifecycle.

---

## 3. What IS Platform-Specific

### 3.1 UI Layer

| Component | Android | iOS (future) | Web (future) |
|---|---|---|---|
| UI Framework | Jetpack Compose | SwiftUI | React/Svelte |
| Navigation | Navigation Compose | NavigationStack | React Router |
| Theming | Material 3 | Custom/SwiftUI | CSS/Tailwind |
| 3D Viewport | WebView + Three.js | WKWebView + Three.js | iframe + Three.js |
| Storage | DataStore | UserDefaults/Keychain | IndexedDB/localStorage |

### 3.2 Platform Services

| Service | Android | iOS (future) | Web (future) |
|---|---|---|---|
| HMAC Signing | Android Keystore | Secure Enclave / Keychain | Web Crypto API |
| Biometric | BiometricPrompt | LocalAuthentication | WebAuthn |
| Notifications | FCM/APNs | APNs | Service Workers |
| File System | App-private storage | App container | OPFS |

---

## 4. Recommended Architecture

### 4.1 Kotlin Multiplatform (KMP)

**Status:** Evaluate, do not assume. Requires ADR with evidence.

KMP would allow sharing:
- Domain models
- Content validation
- Business rules
- Content loading (from bundled JSON)
- Assessment grading

NOT shared:
- UI (platform-native)
- Storage (platform-native)
- 3D viewport (WebView on both)

**Evaluation criteria:**
1. Does KMP add build complexity that outweighs code sharing?
2. Can the education domain be cleanly separated from UI?
3. Is the team experienced with KMP?
4. Does the content schema serialize cleanly across platforms?

### 4.2 Alternative: Shared Content, Native Everything Else

- Content files (JSON) are platform-independent by nature
- Each platform implements its own content loader, UI, and storage
- Domain logic is simple enough to re-implement (not duplicate complex algorithms)
- This avoids KMP build complexity while maintaining content portability

---

## 5. Content Format Portability

### 5.1 Current: Bundled JSON

Content is JSON files in `assets/education/`. This format works on any platform:
- Android: `assets/` directory
- iOS: Bundle resources
- Web: Static files or API response

### 5.2 Future: Content Package Format

For downloadable content packages:
- ZIP archive containing JSON files + assets (images, 3D models)
- Manifest file listing contents and versions
- Signature file for integrity verification
- Delta-update support (download only changed files)

### 5.3 Content API (Future)

When cloud content delivery exists:
- RESTful API serving the same JSON structure
- Versioned endpoints (v1, v2, ...)
- Content negotiation (language, device capabilities)
- Offline caching with sync

---

## 6. 3D Viewport Portability

The 3D viewport uses Three.js in a WebView. This is inherently cross-platform:

| Platform | WebView | Three.js |
|---|---|---|
| Android | android.webkit.WebView | Bundled JS |
| iOS | WKWebView | Bundled JS |
| Web | iframe | Native JS |

**Key insight:** The Three.js code is the same on all platforms. Only the container changes.

---

## 7. Authentication Portability

The identity model (`IDENTITY_ARCHITECTURE.md`) is platform-independent:
- ZylForgeIdentity, Person, Role, Organization, Membership, Entitlement
- These are pure data classes, no platform dependencies

Authentication flow:
- OAuth2/OIDC: standard protocol, platform-agnostic
- Token storage: platform-specific (Android Keystore, iOS Keychain, Web Crypto)

---

## 8. Assessment Portability

Assessment logic is simple and platform-independent:
- Multiple choice: compare selected option to correct answer
- Numeric: compare with tolerance
- True/false: compare to expected

**Platform-specific:**
- UI rendering (radio buttons, text fields)
- Submission to backend (future)
- Offline queue management

---

## 9. Progress Tracking Portability

Progress is a simple data model:
- Path progress: which lessons completed, quiz scores, timestamps
- Skill levels: numeric values per skill category
- Competencies: list of earned competency IDs

**Platform-specific:**
- Storage (DataStore / UserDefaults / localStorage)
- Sync protocol (future)

---

## 10. Implementation Recommendation

### Phase 1: Android (Current)
- All code in Kotlin/Compose
- Content in bundled JSON
- No KMP, no shared modules

### Phase 2: Extract Shared Module (When iOS Starts)
- Move domain models to a shared Kotlin module
- Move content validation to shared module
- Move content loading to shared module (with expect/actual for file I/O)
- Keep UI and platform services platform-specific

### Phase 3: iOS Client
- SwiftUI for UI
- WKWebView for 3D viewport
- Shared Kotlin module via KMP
- iOS-specific storage (Keychain, UserDefaults)

### Phase 4: Web Client (If Needed)
- React/Svelte for UI
- iframe for 3D viewport
- API-first content delivery
- Browser storage (IndexedDB)

---

## 11. Decision Required

Before starting iOS implementation, the following decisions need owner authorization:

1. **KMP vs. reimplementation**: Is the code-sharing benefit worth the KMP build complexity?
2. **Content delivery**: Bundled vs. API vs. hybrid?
3. **iOS minimum version**: iOS 16+ (for modern SwiftUI)?
4. **Shared design system**: Custom or platform-native (Material for iOS)?
5. **Timeline**: When does iOS need to ship?

---

## 12. Current State

| Component | Status | Portability |
|---|---|---|
| Content schema (Kotlin) | **IMPLEMENTED** | No Android deps — ready for KMP |
| Content validation (Kotlin) | **IMPLEMENTED** | No Android deps — ready for KMP |
| Content loader (Kotlin) | **IMPLEMENTED** | Android-specific (uses Context for assets) |
| Content files (JSON) | **IMPLEMENTED** | Fully portable |
| Domain models | **IMPLEMENTED** | No Android deps — ready for KMP |
| Learning UI (Compose) | **IMPLEMENTED** | Android-specific |
| 3D viewport (WebView) | **EXISTING** | Portable (Three.js is cross-platform) |
| iOS client | **NOT STARTED** | — |
| Web client | **NOT STARTED** | — |

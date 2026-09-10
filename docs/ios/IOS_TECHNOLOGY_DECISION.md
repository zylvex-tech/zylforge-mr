# ADR-001: iOS Presentation Layer — Native Swift/SwiftUI

**Status:** Accepted
**Date:** 2026-09-10
**Deciders:** ZylForge Engineering

---

## Context

ZylForge Education needs an iOS client. The directive specifies:

> "Do NOT automatically choose Flutter, React Native, Kotlin Multiplatform, Compose Multiplatform or another cross-platform framework. Preferred default for the iOS presentation layer is: Swift, SwiftUI unless repository evidence provides a compelling reason otherwise."

The current state:
- Android app exists with26 Kotlin files, Jetpack Compose UI, package `com.zylvex.zylforgetutorial`
- No KMP (Kotlin Multiplatform) configured — no `kotlin.multiplatform` plugin, no `commonMain`/`iosMain` source sets
- No shared modules — `settings.gradle.kts` includes only `:app`
- Domain models in `ContentSchema.kt` are Android-free (no Android imports) but not extracted to a shared module
- Content is JSON files — inherently platform-independent
- Development machine is Windows 11 — no Xcode, no Swift toolchain, no iOS Simulator
- On Windows, KMP iOS compilation is equally impossible as native Swift compilation

---

## Decision

**Use native Swift/SwiftUI for the iOS presentation layer.**

Domain models are maintained as Swift structs/enums mirroring the Kotlin data classes. The cross-platform contract is the JSON content files, validated by a shared JSON Schema.

---

## Alternatives Considered

### 1. Kotlin Multiplatform (KMP)

**Pros:**
- Domain code written once in Kotlin
- Kotlin data classes compile to Swift frameworks
- Shared validation logic

**Cons:**
- Not configured in the repository — requires significant setup (Gradle plugin, source sets, framework targets)
- On Windows, KMP iOS compilation requires a Mac anyway (Kotlin/Native targets macOS/iOS)
- Adds a dependency on the Kotlin/Native toolchain and its version compatibility with Xcode
- The domain models are small (~10 types) — the overhead of KMP setup exceeds the benefit
- Requires maintaining KMP-specific build configuration alongside the Android app

**Verdict:** Not justified for the current scope. KMP becomes interesting when the domain layer grows significantly or when a Mac build environment is available for both KMP and native Swift.

### 2. Flutter

**Pros:**
- Single codebase for iOS and Android
- Hot reload for development
- Large ecosystem

**Cons:**
- Directive explicitly warns against automatic selection
- Requires rewriting the existing Android UI (Jetpack Compose → Dart/Flutter)
- The Android app is functional — rewriting adds risk with no benefit
- Flutter's Material Design doesn't match Apple's HIG — requires significant iOS-specific adaptation
- Adds a framework dependency (Flutter SDK, Dart runtime)
- The education content is JSON — no code sharing benefit from Flutter

**Verdict:** Rewrites the existing Android app for no gain. Rejected.

### 3. React Native

**Pros:**
- Cross-platform with JavaScript/TypeScript
- Large ecosystem

**Cons:**
- Directive warns against automatic selection
- Requires rewriting the Android UI
- JavaScript bridge adds performance overhead for 3D viewport
- The Three.js viewport already works natively in WKWebView — React Native adds complexity
- Requires Node.js toolchain

**Verdict:** Adds complexity without solving any problem the project has. Rejected.

### 4. Compose Multiplatform

**Pros:**
- Reuses existing Jetpack Compose UI code
- Kotlin-first

**Cons:**
- Compose Multiplatform for iOS is still maturing (beta as of 2026)
- Requires KMP setup (same overhead as option1)
- On Windows, iOS compilation requires a Mac anyway
- The existing Android UI is designed for Material Design — iOS users expect HIG-native controls
- Directive prefers Swift/SwiftUI unless evidence compels otherwise

**Verdict:** Premature for production iOS. The technology is promising but not production-ready for a commercial app. Rejected for now.

---

## Consequences

### Positive

- **Idiomatic iOS code:** SwiftUI with NavigationStack, native controls, proper Dynamic Type
- **No framework overhead:** No bridge, no Dart/JS runtime, no KMP framework binary
- **Apple HIG compliance:** Native SwiftUI views follow Apple's design guidelines automatically
- **Xcode integration:** Full access to Instruments, Accessibility Inspector, TestFlight
- **Smaller binary:** No cross-platform framework in the app bundle
- **Future flexibility:** Can adopt KMP later for domain code if scope grows

### Negative

- **Domain models maintained in two languages:** Kotlin (Android) and Swift (iOS). Mitigated by:
  - JSON Schema as single source of truth for the content contract
  - ContentValidator in both platforms enforcing the same rules
  - Both platforms consume the same JSON content files
- **No code sharing for validation logic:** ContentValidator is implemented twice. Mitigated by:
  - Validation logic is simple (~100 lines)
  - Changes to validation are rare after initial implementation
  - JSON Schema can be used for programmatic validation in the future

### Risks

- Swift code authored on Windows cannot be compiled until a Mac is available
- Both domain models must be kept in sync manually (mitigated by JSON Schema)

---

## Implementation

- Swift domain models in `ios/ZylForgeEducation/ZylForgeEducation/Domain/Education/`
- JSON Schema at `ios/SharedContentSchema.json`
- Content JSON files at `ios/content/` (copied from Android)
- Swift tests in `ios/ZylForgeEducation/ZylForgeEducationTests/`

---

## Related Decisions

- ADR-002 (Android): Canonical content classification
- ADR-004 (Android): Mobile has NO geometry kernel
- ADR-005 (Android): One ZylForge Identity

---

## References

- Directive: "Preferred default for the iOS presentation layer is: Swift, SwiftUI"
- Directive: "Do NOT automatically choose Flutter, React Native, Kotlin Multiplatform"
- Directive: "Evaluate whether domain/content contracts should be: A. language-neutral schemas shared by Android/iOS/Web"

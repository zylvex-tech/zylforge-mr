# ZylForge Android — Production Readiness Report

**Date:** 2026-09-10  
**Build:** versionCode=2, versionName="1.1.0"  
**Toolchain:** AGP 8.7.3, compileSdk 35, targetSdk 35, minSdk 26, Kotlin 2.0.21, Gradle 8.13, JDK 17  
**Classification:** DEVELOPMENT

---

## Executive Summary

ZylForge Android Education is a fully functional learning platform with 5 colour palettes, 30 bundled education lessons, an AI tutor, subscription management, HMAC-signed audit chain, and a Three.js 3D viewport. The app compiles clean, all 70 unit tests pass, and release builds succeed.

However, **every significant external integration is currently demo/simulated**. Authentication, subscription billing, and AI backend are all local-only. No real user data leaves the device. This is honest and correctly disclosed via `DemoModeBanner` on every affected screen. The app is not production-ready for real users.

---

## 1. Build & Toolchain

| Item | Status | Classification |
|------|--------|----------------|
| AGP version | 8.7.3 (compileSdk 35) | AUTOMATED-TEST VERIFIED |
| compileSdk / targetSdk | 35 | DEVELOPMENT — Google Play may require targetSdk 35 for new app submissions in 2026 |
| minSdk | 26 (Android 8.0) | AUTOMATED-TEST VERIFIED |
| Kotlin | 2.0.21 | AUTOMATED-TEST VERIFIED |
| JDK | 17.0.20.1 | AUTOMATED-TEST VERIFIED |
| Gradle | 8.13 | AUTOMATED-TEST VERIFIED |
| Compose BOM | 2024.12.01 | AUTOMATED-TEST VERIFIED |
| Release build | assembleRelease + bundleRelease succeed | AUTOMATED-TEST VERIFIED |

**External Blocker:** AGP 8.8.0 (required for compileSdk 36) cannot be downloaded due to network issues on this machine. The build is functional at compileSdk 35.

---

## 2. Security

| Item | Status | Classification |
|------|--------|----------------|
| No hardcoded secrets | PASS — grep clean for api_key, secret, password, token, sk_live, pk_live | VERIFIED |
| HMAC keys in Android Keystore | PASS — KeystoreHelper generates random 256-bit keys | IMPLEMENTED |
| Install-salt persistence | PASS — UUID persisted in DataStore | IMPLEMENTED |
| Context-separated HMAC | PASS — signWithContext derives composite key | IMPLEMENTED |
| network_security_config | PASS — cleartext HTTP blocked | IMPLEMENTED |
| android:debuggable | Not set in manifest — defaults to false for release | VERIFIED |
| android:allowBackup | true — acceptable for education app, but flagged for production | P2 |
| Signing config | Env-var driven, no hardcoded passwords | VERIFIED |
| Logging | SafeLog wrapper prevents Log.d crashes in unit tests; no sensitive data logged | IMPLEMENTED |
| WebView (ThreeViewport) | JavaScript enabled for Three.js rendering; no file access | VERIFIED |

---

## 3. HMAC / Keystore

| Item | Status | Classification |
|------|--------|----------------|
| First-run key creation | PASS — KeystoreHelper generates on first call | IMPLEMENTED |
| Signing consistency | PASS — sign() delegates to signWithContext() | IMPLEMENTED |
| Context separation | PASS — different context salts produce different signatures | IMPLEMENTED |
| Install-salt persistence | PASS — UUID persisted, stable across restarts | IMPLEMENTED |
| No exported raw key | PASS — key never leaves Keystore | VERIFIED |
| No hardcoded fallback | PASS — no fallback key exists | VERIFIED |

**Note:** KeystoreHelper uses Android Keystore APIs which require instrumentation tests for full verification. Unit tests verify the surrounding logic.

---

## 4. Authentication

| Item | Status | Classification |
|------|--------|----------------|
| AuthService interface | PASS — clean abstraction over auth providers | IMPLEMENTED |
| DemoAuthService | PASS — local validation, synthetic users, properly labeled demo | DEMO ONLY |
| AuthViewModel | PASS — state machine with loading/error/success states | IMPLEMENTED |
| AuthScreen UI | PASS — email/password, sign-up toggle, guest mode, social buttons | IMPLEMENTED |
| Email validation | PASS — format check in DemoAuthService | IMPLEMENTED |
| Password validation | PASS — minimum 6 characters | IMPLEMENTED |
| Google Sign-In | NOT IMPLEMENTED — returns "not configured" | BLOCKED — external commissioning required |
| GitHub OAuth | NOT IMPLEMENTED — returns "not configured" | BLOCKED — external commissioning required |
| Token storage | NOT IMPLEMENTED — no EncryptedSharedPreferences | BLOCKED — requires production auth provider |
| Token refresh | NOT IMPLEMENTED — always returns true in demo | BLOCKED — requires production auth provider |

---

## 5. Subscription / Billing

| Item | Status | Classification |
|------|--------|----------------|
| BillingService interface | PASS — clean abstraction | IMPLEMENTED |
| DemoBillingService | PASS — in-memory tier switching, properly labeled demo | DEMO ONLY |
| EntitlementManager | PASS — tier derivation from purchases, feature gating | IMPLEMENTED |
| Tier model (FREE/PRO/ENTERPRISE) | PASS — complete feature matrix | IMPLEMENTED |
| Product configuration | PASS — product IDs defined | DEMO ONLY |
| Play Billing Client | NOT IMPLEMENTED — no dependency added | BLOCKED — external commissioning required |
| Purchase verification | NOT IMPLEMENTED — no server-side verification | BLOCKED — requires production backend |
| Enterprise handling | NOT IMPLEMENTED — documented as outside consumer billing | BLOCKED — requires organizational entitlement system |

---

## 6. AI Tutor

| Item | Status | Classification |
|------|--------|----------------|
| AiTutorService interface | PASS — clean abstraction | IMPLEMENTED |
| DemoAiTutorService | PASS — pre-built responses, properly labeled demo | DEMO ONLY |
| AttachmentValidator | PASS — MIME type allowlist, 10MB size limit | IMPLEMENTED |
| Chat UI | PASS — message list, input, file attachment, voice dictation | IMPLEMENTED |
| Speech-to-text | PASS — Android SpeechRecognizer with RecognitionListener | IMPLEMENTED |
| Production AI backend | NOT IMPLEMENTED | BLOCKED — requires AI service configuration |
| Streaming responses | DEMO ONLY — simulated chunk delivery | DEMO ONLY |
| Rate limiting | NOT IMPLEMENTED — entitlement check exists but not enforced in UI | PARTIAL |
| Offline support | NOT IMPLEMENTED | NOT IMPLEMENTED |

---

## 7. Data Persistence

| Item | Status | Classification |
|------|--------|----------------|
| DataStore (Preferences) | PASS — theme, egress, tutorial, institution, install-salt | IMPLEMENTED |
| Progress persistence | PASS — JSON in DataStore with error recovery | IMPLEMENTED |
| Content loading | PASS — bundled JSON assets with schema validation | IMPLEMENTED |
| Theme persistence | PASS — mode + palette across restarts | IMPLEMENTED |
| Process death recovery | PASS — DataStore survives; in-memory state resets to defaults | IMPLEMENTED |
| Data migration | NOT IMPLEMENTED — no versioned migration system | P2 |

---

## 8. Testing

| Item | Status | Classification |
|------|--------|----------------|
| Unit test count | 70 tests across 5 files | AUTOMATED-TEST VERIFIED |
| ContentLoaderTest | 17 tests — JSON parsing, extension helpers | AUTOMATED-TEST VERIFIED |
| DemoAuthServiceTest | 16 tests — sign-in, sign-up, sign-out, errors | AUTOMATED-TEST VERIFIED |
| EntitlementManagerTest | 11 tests — tier derivation, feature gating, quotas | AUTOMATED-TEST VERIFIED |
| AttachmentValidatorTest | 11 tests — MIME types, size limits | AUTOMATED-TEST VERIFIED |
| ContentParsingTest | 15 tests — section/question parsing | AUTOMATED-TEST VERIFIED |
| Integration/instrumentation tests | NOT IMPLEMENTED | NOT IMPLEMENTED |
| UI/Compose tests | NOT IMPLEMENTED | NOT IMPLEMENTED |
| Navigation tests | NOT IMPLEMENTED | NOT IMPLEMENTED |

---

## 9. Accessibility

| Item | Status | Classification |
|------|--------|----------------|
| contentDescription on icons | 13 null instances — mostly leading icons in text fields (acceptable pattern) | PARTIAL |
| Password visibility toggle | PASS — has "Show password" / "Hide password" labels | IMPLEMENTED |
| Microphone button | PASS — has "Voice input" / "Stop listening" labels | IMPLEMENTED |
| Navigation icons | PASS — all bottom bar items have text labels | IMPLEMENTED |
| TalkBack support | NOT VERIFIED — requires physical device testing | NOT VERIFIED |
| Touch target sizes | MOSTLY PASS — buttons ≥40dp, but some IconButton at 24dp | PARTIAL |
| Font scaling | NOT VERIFIED | NOT VERIFIED |
| Contrast ratios | NOT VERIFIED — requires automated tooling | NOT VERIFIED |

---

## 10. Performance

| Item | Status | Classification |
|------|--------|----------------|
| mutableStateListOf | PASS — properly wrapped in remember() in Composables | VERIFIED |
| LazyColumn usage | PASS — AiTutorScreen uses LazyColumn with key | VERIFIED |
| Compose recomposition | NOT PROFILED — requires Android Studio profiler | NOT PROFILED |
| Main thread I/O | PASS — no blocking I/O on main thread in Composables | VERIFIED |
| Memory leaks | NOT PROFILED — SpeechRecognizer properly destroyed in DisposableEffect | PARTIAL |
| Startup time | NOT PROFILED | NOT PROFILED |

---

## 11. Compliance

| Item | Status | Classification |
|------|--------|----------------|
| DemoModeBanner on Auth | PASS — "Demo mode — authentication is simulated" | IMPLEMENTED |
| DemoModeBanner on Subscription | PASS — "Demo mode — no real purchases" | IMPLEMENTED |
| DemoModeBanner on AI Tutor | PASS — "Demo mode — responses are pre-built" | IMPLEMENTED |
| No fake purchases | PASS — DemoBillingService clearly labeled | VERIFIED |
| No fake authentication | PASS — DemoAuthService clearly labeled | VERIFIED |
| No fake AI | PASS — DemoAiTutorService clearly labeled | VERIFIED |
| Privacy policy | NOT IMPLEMENTED | BLOCKED — required for Play Store |
| Terms of service | NOT IMPLEMENTED | BLOCKED — required for Play Store |

---

## 12. Files Created / Modified This Session

### New Files
| File | Purpose |
|------|---------|
| `auth/AuthService.kt` | Authentication interface abstraction |
| `auth/DemoAuthService.kt` | Demo auth implementation |
| `auth/AuthViewModel.kt` | Auth state machine ViewModel |
| `billing/BillingService.kt` | Billing interface abstraction |
| `billing/DemoBillingService.kt` | Demo billing implementation |
| `billing/EntitlementManager.kt` | Tier derivation and feature gating |
| `ai/AiTutorService.kt` | AI service interface + AttachmentValidator |
| `ai/DemoAiTutorService.kt` | Demo AI implementation |
| `util/SafeLog.kt` | Unit-test-safe logging wrapper |
| `src/test/.../auth/DemoAuthServiceTest.kt` | 16 auth tests |
| `src/test/.../billing/EntitlementManagerTest.kt` | 11 entitlement tests |
| `src/test/.../ai/AttachmentValidatorTest.kt` | 11 attachment validation tests |

### Modified Files
| File | Change |
|------|--------|
| `gradle/libs.versions.toml` | Added coroutines-test 1.8.1 |
| `app/build.gradle.kts` | Added testImplementation for coroutines-test |
| `billing/DemoBillingService.kt` | Fixed PurchaseResult reference |

---

## 13. Maturity Classification

### **DEVELOPMENT**

**Rationale:** The app is architecturally sound with clean service abstractions, comprehensive unit tests, and honest demo disclosures. However, every significant external integration (auth, billing, AI) is simulated. No real user data flows to any backend. The app cannot be submitted to Google Play in its current state because:

1. No production auth provider configured
2. No Google Play Billing integration
3. No production AI backend
4. No privacy policy or terms of service
5. No release signing key configured (env vars empty)

**What works:**
- Full UI with 5 colour palettes
- 30 bundled education lessons with progress tracking
- AI tutor with pre-built responses
- Subscription tier model with feature gating
- Three.js 3D viewport with 8 modelling operations
- HMAC-signed audit chain with device-bound keys
- Clean architecture with service abstractions

**What blocks production:**
- Auth provider (Firebase/custom backend) — BLOCKED
- Google Play Billing — BLOCKED
- AI backend — BLOCKED
- Release signing key — BLOCKED
- Privacy policy / ToS — BLOCKED

**Next milestone:** Commissioning one external service (auth OR billing) would move classification to FUNCTIONAL ALPHA.

---

*Report generated: 2026-09-10*

# ZylForge Tutorial — Full Application Report

**Version**: 1.1.0 (versionCode 2)
**Date**: 2026-09-12
**Package**: `com.zylvex.zylforgetutorial`
**Min SDK**: 26 (Android 8.0) | **Target SDK**: 35
**Architecture**: Pure Kotlin + Jetpack Compose, no native code

---

## Table of Contents

1. [What ZylForge Is](#1-what-zylforge-is)
2. [Complete Feature Inventory](#2-complete-feature-inventory)
3. [App Architecture](#3-app-architecture)
4. [Education System](#4-education-system)
5. [Gamification System](#5-gamification-system)
6. [AI Tutor](#6-ai-tutor)
7. [3D Modelling Viewport](#7-3d-modelling-viewport)
8. [Security & Governance](#8-security--governance)
9. [Billing & Entitlements](#9-billing--entitlements)
10. [Theme System](#10-theme-system)
11. [Data Persistence](#11-data-persistence)
12. [File Inventory](#12-file-inventory)
13. [Human Steps Required](#13-human-steps-required)
14. [Recommended Upgrades](#14-recommended-upgrades)
15. [Build & Sign](#15-build--sign)

---

## 1. What ZylForge Is

ZylForge Tutorial is an Android learning platform for mechanical engineering CAD (Computer-Aided Design). It teaches users 3D modelling, finite element analysis (FEA), computer-aided manufacturing (CAM), materials science, and assembly design through a structured 10-course, 22-module, 20-lesson curriculum. It combines interactive lessons with quizzes, exercises, an AI tutor, a 3D viewport, gamification (XP, levels, badges, streaks), and institutional governance features.

---

## 2. Complete Feature Inventory

### Core Screens (16 total)

| Screen | Route | What It Does |
|---|---|---|
| **Welcome** | `/welcome` | Animated landing page with NASA-inspired grid, glowing ZylForge branding, feature highlights, and entry CTAs |
| **Tutorial Steps** | `/tutorial` | 8-step onboarding walkthrough covering all major features with "Learn more" links |
| **Learning Path** | `/learn` | Hierarchical content browser: Path → Course → Module → Lesson with breadcrumbs |
| **Lesson Viewer** | `/lesson/{id}` | Multi-section lesson viewer with text, references, demonstrations, exercises, and 7 quiz question types |
| **My Progress** | `/progress` | Learner progress dashboard with per-course/module/lesson completion bars |
| **Achievements** | `/achievements` | Gamification hub: XP/level card, streak counter, badge gallery, stats, encouragement messages |
| **AI Tutor** | `/aitutor` | AI chat with conversation memory, voice input, file attachments, quick-action chips, markdown rendering |
| **Modelling Demo** | `/modelling` | 3D viewport with Three.js rendering, 23 operations listed, extrude controls, auto-rotation |
| **Materials Library** | `/materials` | Searchable database of 15 engineering materials with density, yield strength, Young's modulus |
| **Institution Governance** | `/institution` | HMAC-chained audit trail demo with tamper detection |
| **Settings** | `/settings` | Appearance (6 palettes, 3 modes), AI config, subscription, egress controls, learning resources, governance |
| **Help Guide** | `/helpguide` | Searchable 8-section help guide with expandable items |
| **Help (Docs)** | `/help/{path}` | Renders bundled Markdown documentation |
| **Auth** | `/auth` | Email/password sign-in, sign-up, forgot password, social login placeholders, guest mode |
| **Subscription** | `/subscription` | 3-tier paywall (FREE/PRO/ENTERPRISE) with monthly/yearly toggle |
| **Modelling Demo** | `/modelling` | Three.js 3D viewport with operation list |

### Bottom Navigation (5 tabs)
Learn, Features (Tutorial), Modelling, AI Tutor, Settings

---

## 3. App Architecture

### Source Files: 54 Kotlin files

```
com.zylvex.zylforgetutorial/
├── MainActivity.kt                          # Entry point
├── ZylForgeApplication.kt                   # Koin DI setup (9 registrations)
├── ai/
│   ├── AiTutorService.kt                    # Interface
│   ├── DemoAiTutorService.kt                # Stub for testing
│   ├── LLMTutorService.kt                   # Production: OpenAI/Anthropic HTTP
│   └── SuperIntelligentAiTutorService.kt    # Offline keyword-routed tutor (80-line system prompt)
├── auth/
│   ├── AuthService.kt                       # Interface
│   ├── AuthViewModel.kt                     # ViewModel
│   ├── DemoAuthService.kt                   # In-memory mock
│   └── FirebaseAuthService.kt              # Firebase Auth wrapper
├── billing/
│   ├── BillingService.kt                    # Interface
│   ├── DemoBillingService.kt                # Mock billing
│   ├── EntitlementManager.kt               # 3-tier entitlement logic
│   └── PlayBillingService.kt               # Google Play Billing wrapper
├── data/
│   ├── PreferencesRepository.kt             # Theme, egress, tutorial state
│   ├── PreferencesViewModel.kt
│   ├── ProgressRepository.kt                # Learner progress persistence
│   ├── ProgressViewModel.kt
│   ├── SubscriptionViewModel.kt
│   └── education/
│       ├── ContentLoader.kt                 # JSON asset parser
│       └── ContentRepository.kt             # Content query layer
├── domain/education/
│   ├── ContentSchema.kt                     # Full domain model (sealed classes, enums)
│   ├── ContentValidator.kt                  # Structural validation
│   ├── GamificationEngine.kt                # XP, levels, badges, streaks, DataStore
│   └── ProgressModels.kt                    # Progress data classes
├── security/
│   ├── EgressGuard.kt                       # Network egress gatekeeper (HMAC-signed)
│   ├── HmacAuditChain.kt                    # Tamper-evident audit trail
│   └── KeystoreHelper.kt                    # Android Keystore wrapper
├── ui/
│   ├── components/
│   │   ├── BadgeUnlockToast.kt              # Badge unlock animation
│   │   ├── DemoModeBanner.kt               # Demo mode indicator
│   │   ├── LevelUpOverlay.kt               # Level-up celebration overlay
│   │   ├── MarkdownText.kt                 # Markdown renderer
│   │   ├── ThreeViewport.kt                # Three.js WebView viewport
│   │   └── XpGainPopup.kt                 # XP gain floating animation
│   ├── navigation/
│   │   └── ZylForgeNavGraph.kt             # 16 routes, bottom nav
│   ├── screens/
│   │   ├── WelcomeScreen.kt
│   │   ├── TutorialStepsScreen.kt
│   │   ├── TutorialStep.kt
│   │   ├── HelpScreen.kt
│   │   ├── InstitutionScreen.kt
│   │   ├── MaterialsScreen.kt
│   │   ├── ModellingDemoScreen.kt
│   │   ├── SettingsScreen.kt
│   │   ├── ai/AiTutorScreen.kt
│   │   ├── auth/AuthScreen.kt
│   │   ├── education/
│   │   │   ├── AchievementsScreen.kt
│   │   │   ├── HelpGuideScreen.kt
│   │   │   ├── LearningPathScreen.kt
│   │   │   ├── LessonViewerScreen.kt
│   │   │   └── MyProgressScreen.kt
│   │   └── subscription/SubscriptionScreen.kt
│   └── theme/
│       ├── Color.kt                         # 6 palettes, Zinc scale, glass tokens
│       └── Theme.kt                         # 12 theme variants (6 palettes × dark/light)
└── util/SafeLog.kt
```

### Dependency Injection (Koin — 9 registrations)

| Singleton | Implementation |
|---|---|
| `AiTutorService` | `LLMTutorService` (if API key set) → `SuperIntelligentAiTutorService` (fallback) |
| `AuthService` | `FirebaseAuthService` (if Firebase available) → `DemoAuthService` (fallback) |
| `BillingService` | `PlayBillingService` (if Play available) → `DemoBillingService` (fallback) |
| `EntitlementManager` | `EntitlementManager(get())` |
| `GamificationEngine` | `GamificationEngine(androidContext())` |
| `PreferencesViewModel` | `PreferencesViewModel(get())` |
| `ProgressViewModel` | `ProgressViewModel(get())` |
| `SubscriptionViewModel` | `SubscriptionViewModel(get())` |
| `AuthViewModel` | `AuthViewModel(get())` |

---

## 4. Education System

### Content Hierarchy
```
LearningPath (1)
  └── Course (10)
        └── Module (22)
              └── Lesson (20)
                    └── Section (5 types: Text, Reference, Demonstration, Exercise, Quiz)
```

### 10 Courses

| # | Course ID | Title | Level |
|---|---|---|---|
| 1 | cad-foundations | CAD Foundations | BEGINNER |
| 2 | primitive-modelling | Primitive Modelling | BEGINNER |
| 3 | profile-to-form | Profile to Form | BEGINNER |
| 4 | boolean-operations | Boolean Operations | INTERMEDIATE |
| 5 | detail-features | Detail Features | INTERMEDIATE |
| 6 | loft-sweep | Loft & Sweep | INTERMEDIATE |
| 7 | assembly-intro | Assembly Introduction | INTERMEDIATE |
| 8 | engineering-analysis | Engineering Analysis (FEA) | ADVANCED |
| 9 | surface-modelling | Surface Modelling | ADVANCED |
| 10 | cam-manufacturing | CAM Manufacturing | ADVANCED |

### 20 Lessons

| Lesson | Topic | Level | Question Types Used |
|---|---|---|---|
| coordinate-systems | 3D coordinate systems | BEGINNER | Multiple choice, true/false |
| units-conventions | SI units and conventions | BEGINNER | Multiple choice, numeric |
| primitives | Geometric primitives | BEGINNER | Multiple choice, matching |
| design-intent | Design intent in CAD | BEGINNER | Scenario, multiple choice |
| extrusion-concepts | Extrusion theory | BEGINNER | Numeric, multiple choice |
| extrusion-practice | Hands-on extrusion | BEGINNER | Exercise, multiple choice |
| boolean-ops | Boolean operations | INTERMEDIATE | Fill-in-blank, true/false |
| boolean-workflow | Multi-step boolean workflows | INTERMEDIATE | Ordering, scenario |
| fillet-chamfer | Fillet and chamfer | INTERMEDIATE | Matching, multiple choice |
| hole-pattern | Holes and patterns | INTERMEDIATE | Numeric, fill-in-blank |
| loft | Loft operations | INTERMEDIATE | Ordering, multiple choice |
| sweep | Sweep operations | INTERMEDIATE | Matching, scenario |
| assembly | Assembly fundamentals | INTERMEDIATE | Ordering, true/false |
| constraints | Constraints and joints | INTERMEDIATE | Fill-in-blank, multiple choice |
| materials | Material selection | ADVANCED | Matching, numeric |
| fea | Finite Element Analysis | ADVANCED | Ordering, scenario |
| nurbs | NURBS curves and surfaces | ADVANCED | Matching, multiple choice |
| surface-ops | Surface operations | ADVANCED | Ordering, fill-in-blank |
| cam | CAM fundamentals | ADVANCED | Scenario, ordering |
| toolpath | Toolpath generation | ADVANCED | Numeric, ordering |

### 7 Question Types
1. **Multiple Choice** — tap to select, green/red feedback
2. **True/False** — binary choice
3. **Numeric** — type a number, validated against correct answer
4. **Fill in the Blank** — free text input, case-insensitive matching
5. **Matching** — tap-to-pair left/right columns
6. **Ordering** — arrange items in correct sequence
7. **Scenario** — real engineering problems requiring multi-step reasoning

### Content Validation
`ContentValidator.kt` checks: duplicate IDs, broken references, missing required fields, invalid hierarchy, unknown operation names (23 known), classification mismatches, unsupported schema versions.

---

## 5. Gamification System

### XP Awards

| Action | XP | Multiplier (ADVANCED) |
|---|---|---|
| Correct quiz answer | 10 | 1.5× |
| Wrong quiz answer | 2 | 1.5× |
| Exercise complete | 25 | 1.5× |
| Lesson complete | 50 | 1.5× |
| Course complete | 200 | 1.5× |
| Streak day | 5 | 1.5× |
| Streak bonus | 1.5× | — |

### Level Progression (10 levels)

| Level | Name | XP Required |
|---|---|---|
| 1 | Novice | 0 |
| 2 | Apprentice | 700 |
| 3 | Journeyman | 900 |
| 4 | Craftsman | 1,100 |
| 5 | Artisan | 1,300 |
| 6 | Expert | 1,500 |
| 7 | Master | 1,700 |
| 8 | Grandmaster | 1,900 |
| 9 | Sage | 2,100 |
| 10 | Legend | 2,300 |

**Formula**: `500 + (level × 200)` per level-up

### 17 Badges (3 Tiers)

**BEGINNER (4):**
| Badge | Condition |
|---|---|
| First Steps | Complete first lesson |
| Quiz Rookie | Answer 5 quiz questions |
| Streak Starter | Maintain 3-day streak |
| Foundation Builder | Complete all BEGINNER courses |

**INTERMEDIATE (7):**
| Badge | Condition |
|---|---|
| Boolean Master | Complete boolean-operations course |
| Feature Architect | Complete detail-features course |
| Precision Engineer | 80%+ accuracy on 10 quizzes |
| Consistent Learner | Maintain 7-day streak |
| Loft Expert | Complete loft-sweep course |
| Assembly Pro | Complete assembly-intro course |
| Sweep Specialist | Complete all INTERMEDIATE courses |

**ADVANCED (6):**
| Badge | Condition |
|---|---|
| FEA Explorer | Complete engineering-analysis course |
| Material Scientist | Complete materials lessons |
| Perfect Score | 100% on ADVANCED quiz |
| Marathon Mind | Maintain 30-day streak |
| Grand Scholar | Complete ALL courses |
| Surface Modeler | Complete surface-modelling course |

### Animations
- **XP Gain Popup** — floating "+XP" text with teal glow, slides up and fades
- **Level-Up Overlay** — full-screen celebration with rotating 3D trophy, auto-dismiss 3s
- **Badge Unlock Toast** — bottom slide-in with badge icon and glowing border
- **Streak Fire** — pulsing scale/alpha animation on fire icon
- **Quiz Feedback** — animated green/red card highlights

### Persistence
DataStore (`zylforge_gamification`) stores: player state JSON, unlocked badges JSON, course progress JSON. Survives app restart.

---

## 6. AI Tutor

### Two Modes

| Mode | Implementation | When Used |
|---|---|---|
| **Offline** | `SuperIntelligentAiTutorService` — keyword-routed, 80-line system prompt, 20-turn memory | No API key configured |
| **Online** | `LLMTutorService` — real LLM via HTTP (OpenAI, Anthropic, or compatible) | API key in settings |

### Offline Capabilities
Routes on message content to generate specialized responses for: greetings, help, extrusion, coordinate systems, booleans, fillets/chamfers, holes/patterns, loft, sweep, assembly, materials, FEA, NURBS/surfaces, CAM/manufacturing, tolerances/GD&T, units, design intent, shell/draft, quizzes, certificates/progress, lesson navigation, calculations, contextual follow-ups. Supports file attachments (STEP/IGES/STL/image stubs). Word-by-word streaming at 25ms delay.

### Online Configuration
- **Provider**: OpenAI-compatible (Together, Groq, Ollama, vLLM) or Anthropic Claude
- **Default**: OpenAI GPT-4o, 2048 max tokens, temperature 0.7
- **HTTP**: Raw `HttpURLConnection`, 15s connect / 60s read timeout
- **Fallback**: Automatically falls back to offline mode on network error

### Voice Input
Android `SpeechRecognizer` with runtime `RECORD_AUDIO` permission request.

### Quota (by tier)
- FREE: 10 messages/day
- PRO: 200 messages/day
- ENTERPRISE: Unlimited

---

## 7. 3D Modelling Viewport

### Technology
- `ThreeViewport.kt` renders Three.js in an Android WebView
- Loads `assets/viewport.html` + `assets/three.min.js`
- Supports scene manipulation (rotate, zoom, pan)

### 23 Listed Operations (6 categories)

| Category | Operations |
|---|---|
| Create | Box, Cylinder, Sphere, Cone, Torus |
| Primitive | Extrude, Revolve, Sweep, Loft |
| Boolean | Union, Subtract, Intersect |
| Modify | Fillet, Chamfer, Shell, Draft |
| Transform | Move, Rotate, Scale |
| Heal | Sew, Clean, Offset |

**Status**: 17 operations are educational visualizations (display the concept, no real geometry kernel). 6 operations are geometry previews (render a Three.js approximation). No real CAD kernel is connected.

---

## 8. Security & Governance

### EgressGuard
- Network gatekeeper: every outbound request routed through `permit()`
- When egress disabled (default): throws `EgressBlockedException`, app falls back to local data
- When enabled: signs requests with HMAC-SHA256 via Android Keystore
- User-facing toggle in Settings with live signature demo

### HmacAuditChain
- Tamper-evident audit trail for institutional governance
- Each entry chained: `hash[N] = HMAC-SHA256(key, hash[N-1] || payload)`
- Keys derived from Android Keystore + per-install salt
- Verification walks entire chain, reports first broken link
- Demo on InstitutionScreen with "Add entry" and "Simulate tamper" buttons

### Android Keystore Integration
`KeystoreHelper.kt` wraps Android Keystore for HMAC key generation and signing. Keys are device-bound and never exported.

### Network Security
`network_security_config.xml` blocks cleartext traffic, uses system certificates only.

---

## 9. Billing & Entitlements

### 3 Subscription Tiers

| Feature | FREE | PRO | ENTERPRISE |
|---|---|---|---|
| Learning paths | 1 | Unlimited | Unlimited |
| Lessons per path | 8 | Unlimited | Unlimited |
| AI messages/day | 10 | 200 | Unlimited |
| Export formats | STL | STL/STEP/OBJ/3MF | All + IGES/JT |
| Offline access | Yes | Yes | Yes |
| Priority support | No | Yes | Yes |
| Governance | No | No | Yes |
| Custom branding | No | No | Yes |

### Product IDs
- PRO: `zylforge_pro_monthly`, `zylforge_pro_yearly`
- ENTERPRISE: `zylforge_enterprise_monthly`, `zylforge_enterprise_yearly`

### Implementation
- `DemoBillingService` — in-memory mock, tier resets on restart
- `PlayBillingService` — Google Play Billing Library 7.0.0 wrapper
- `EntitlementManager` — derives tier from active purchases, gates features

---

## 10. Theme System

### 6 Palettes × 2 Modes = 12 Themes

| Palette | Primary | Accent | Character |
|---|---|---|---|
| **Default (Zinc+Teal)** | Zinc-950 | Teal #00D4C8 | Technical, professional |
| **Midnight** | Deep indigo | Violet | Dark, futuristic |
| **Ocean** | Navy | Cyan | Cool, aquatic |
| **Forest** | Deep emerald | Gold | Natural, warm |
| **Sunset** | Burgundy | Amber | Rich, vibrant |
| **Rose** | Deep mauve | Pink | Soft, elegant |

### Display Modes
- System default (follows OS)
- Light
- Dark

### Custom Design Tokens
`ZfExtendedColors` via `LocalZfColors` CompositionLocal: glass surfaces, accent, success, warning, error, card gradients.

---

## 11. Data Persistence

### 3 DataStore Instances (no Room, no SharedPreferences)

| DataStore | Contents |
|---|---|
| `zylforge_prefs` | Theme mode, palette, egress toggle, tutorial step, install salt |
| `zylforge_progress` | Full learner progress (JSON): path → course → module → lesson → section completion, assessment attempts |
| `zylforge_gamification` | Player state (XP, level, streak, lessons, questions, exercises, perfect lessons), badges, course progress |

---

## 12. File Inventory

| Category | Count |
|---|---|
| Kotlin source files | 54 |
| Test files | 5 |
| Lesson JSON assets | 20 |
| Course/module/assessment JSON | 5 |
| Help documentation (Markdown) | 4 |
| Three.js assets | 2 |
| **Total meaningful files** | **90** |

---

## 13. Human Steps Required

These are actions **you** must perform — they cannot be automated in code.

### Immediate (Before First User Testing)

| # | Step | How | Why |
|---|---|---|---|
| 1 | **Install the signed APK** | Transfer `app/build/outputs/apk/release/app-release.apk` to your phone via USB or file share, then open and install | The previous unsigned APK from WhatsApp will not install |
| 2 | **Test the onboarding flow** | Launch the app → tap "Start Learning" → go through the 8-step tutorial → tap "Learn more" on each step | Verify the tutorial renders correctly and help docs load |
| 3 | **Test a full lesson** | Navigate to Learn → select "CAD Foundations" → open "Understanding Coordinate Systems" → read text sections → complete the exercise → take the quiz | Verify XP popup appears, progress saves, achievements update |
| 4 | **Verify gamification persistence** | Complete a lesson, force-stop the app, reopen, check Achievements screen | Verify XP and badges survive app restart |
| 5 | **Test voice input** | Open AI Tutor → tap the microphone icon → speak a question | Verify SpeechRecognizer activates (requires RECORD_AUDIO permission grant) |
| 6 | **Test theme switching** | Settings → Appearance → try all 6 palettes and both dark/light modes | Verify all themes render without crashes |
| 7 | **Test the 3D viewport** | Navigate to Modelling → select an operation → verify Three.js renders | Verify WebView loads and displays the 3D scene |
| 8 | **Test egress toggle** | Settings → Data Sovereignty → toggle egress on/off → observe the HMAC signature demo | Verify the toggle works and the security explanation is clear |

### Short-Term (Before Public Release)

| # | Step | How | Why |
|---|---|---|---|
| 9 | **Create badge icon assets** | Design 17 vector drawables (64×64dp) in Figma/Sketch, export as Android Vector XML, place in `app/src/main/res/drawable/` | Current badges use generic Material icons; custom icons improve perceived quality |
| 10 | **Configure AI API key** | Get an OpenAI or Anthropic API key → enter in Settings → AI Configuration → or set via `local.properties` as `AI_API_KEY` | Without a key, the AI tutor uses the offline keyword router (functional but limited) |
| 11 | **Set up Firebase** | Create a Firebase project → download `google-services.json` → place in `app/` → enable Firebase Auth | Without Firebase, sign-in is demo-only (local guest mode) |
| 12 | **Set up Google Play Billing** | Create a Google Play Developer account → list the 4 products (2 PRO, 2 ENTERPRISE) → link to the app | Without Play Billing, subscription is demo-only |
| 13 | **Review and tune XP values** | See `docs/GAMIFICATION_MANUAL_PROCESSES.md` section 1-2 | Default XP may feel too fast or slow for your audience |
| 14 | **Customize level names** | Edit `GamificationEngine.kt` `getLevelName()` method | Current names (Novice→Legend) are generic; personalize for your brand |
| 15 | **Add RECORD_AUDIO to AndroidManifest.xml** | Add `<uses-permission android:name="android.permission.RECORD_AUDIO" />` before `<application>` | Currently requested at runtime but not declared in manifest (works on most devices but should be explicit) |
| 16 | **Add app screenshots** | Take 4-6 screenshots of key screens for Play Store listing | Required for Play Store submission |
| 17 | **Write Play Store description** | Create short description (80 chars) and full description (4,000 chars) | Required for Play Store submission |
| 18 | **Set up ProGuard/R8 rules** | Review `app/proguard-rules.pro` for any needed keep rules (especially for Koin, Firebase, DataStore) | R8 minification is enabled; verify no runtime crashes from obfuscation |

### Medium-Term (Post-Launch)

| # | Step | How | Why |
|---|---|---|---|
| 19 | **User testing** | Have 5-10 students use the app for 1 week, collect feedback on lesson quality, quiz difficulty, XP pacing | Validate the learning experience before scaling |
| 20 | **Content expansion** | Add more lessons to existing courses, add new courses to the path | 20 lessons covers the foundation; intermediate/advanced content needs depth |
| 21 | **Server-side content updates** | Move from bundled JSON assets to a content API or OTA update mechanism | Currently content is bundled in the APK; updates require a new app release |
| 22 | **Analytics integration** | Add Firebase Analytics or similar to track: lesson completion rates, quiz scores, time-per-lesson, feature usage | Data-driven content improvement |

---

## 14. Recommended Upgrades

### Tier 1 — High Impact, Low Effort

| Upgrade | Impact | Effort | Details |
|---|---|---|---|
| **Offline AI tutor improvements** | High | Low | Expand the keyword router in `SuperIntelligentAiTutorService` to cover more topics, add better contextual follow-ups, increase conversation memory from 20 to 50 turns |
| **Quiz difficulty adaptive** | High | Medium | Track per-question accuracy over time; serve harder questions to users with 80%+ accuracy, easier ones below 50% |
| **Badge custom icons** | Medium | Low | Replace Material icons with branded vector drawables (see section 13, step 9) |
| **Sound effects** | Medium | Low | Add optional sound for XP gain, correct/wrong answers, level up, badge unlock (see `GAMIFICATION_MEDIA_ANIMATIONS.md` section 4) |
| **Haptic feedback** | Medium | Low | Light vibration on XP gain, medium on level up (see `GAMIFICATION_MEDIA_ANIMATIONS.md` section 5) |

### Tier 2 — High Impact, Medium Effort

| Upgrade | Impact | Effort | Details |
|---|---|---|---|
| **Real 3D CAD kernel** | Very High | High | Connect the Three.js viewport to a real geometry engine (e.g., OCCT via WebAssembly, or the existing Rust kernel via Tauri bridge) for actual modelling capability |
| **Offline content caching** | High | Medium | Cache parsed lesson content in Room database for faster load times and offline lesson access without assets |
| **Push notifications** | High | Medium | Daily streak reminders, new content alerts, weekly progress summaries via Firebase Cloud Messaging |
| **Social features** | High | High | Leaderboards, study groups, peer comparison (requires backend) |
| **Spaced repetition** | High | Medium | Revisit previously-learned concepts at optimal intervals (SM-2 algorithm) to improve retention |
| **Dark/light mode per-course** | Medium | Low | Allow content authors to specify preferred theme per lesson for optimal readability |

### Tier 3 — Long-Term Strategic

| Upgrade | Impact | Effort | Details |
|---|---|---|---|
| **Backend API** | Very High | High | User accounts, progress sync across devices, content updates without app release, analytics, social features |
| **Offline-first with sync** | High | High | Work offline, sync progress when connected (Conflict-free Replicated Data Types for progress merging) |
| **Multi-language support** | Medium | High | i18n for lesson content and UI (use Android string resources + content JSON localization) |
| **Tablet/landscape layout** | Medium | Medium | Adaptive layouts for tablet screens, split-view for lesson + quiz |
| **Wearable companion** | Low | Medium | Quick quiz on Wear OS, streak reminders, haptic feedback |
| **AR viewport** | High | Very High | Use ARCore to place 3D models in the real world for visualization |
| **Certification system** | High | Medium | Issue verifiable digital certificates (PDF + QR code) on course completion, with HMAC attestation |
| **Accessibility (a11y)** | High | Medium | Screen reader support, larger text options, high-contrast mode, reduced motion toggle |
| **Widget** | Low | Low | Home screen widget showing streak count, daily XP, next lesson |

### Tier 4 — Content Quality

| Upgrade | Impact | Effort | Details |
|---|---|---|---|
| **Video lessons** | Very High | High | Short video demonstrations for each concept (can use the existing Three.js viewport recordings) |
| **Interactive 3D exercises** | Very High | High | Instead of text-based exercises, let users perform operations in the 3D viewport |
| **Real-world project tutorials** | High | High | End-to-end projects: "Design a phone stand", "Build a gear assembly", "Analyze a bracket" |
| **Certification exams** | High | Medium | Timed, proctored-style assessments that earn official ZylForge certifications |
| **Expert-led content** | High | High | Partner with engineering professionals to create authoritative lesson content |

---

## 15. Build & Sign

### Current Build Status

| Check | Result |
|---|---|
| `compileDebugKotlin` | ✅ PASS |
| `testDebugUnitTest` | ✅ PASS |
| `assembleDebug` | ✅ PASS |
| `assembleRelease` | ✅ PASS |
| Release APK signed | ✅ Yes (self-signed, valid until 2054) |

### Build Commands
```bash
# Set JDK (required — JDK 25 will fail)
export JAVA_HOME="C:/Program Files/Eclipse Adoptium/jdk-17.0.20.1+1"

# Debug build
./gradlew assembleDebug

# Release build (auto-signed via gradle.properties)
./gradlew assembleRelease

# Run tests
./gradlew testDebugUnitTest

# Clean rebuild
./gradlew clean assembleRelease
```

### Signing
- **Keystore**: `app/zylforge-release.keystore` (alias: `zylforge`)
- **Passwords**: Stored in `gradle.properties` (gitignored)
- **Certificate**: Self-signed, SHA384withRSA, 2048-bit RSA, valid 27 years
- **APK output**: `app/build/outputs/apk/release/app-release.apk` (~10 MB)

### Deprecation Warnings (non-blocking)
- `Icons.Filled.ArrowBack` → use `Icons.AutoMirrored.Filled.ArrowBack`
- `Icons.Filled.MenuBook` → use `Icons.AutoMirrored.Filled.MenuBook`
- `Icons.Filled.ArrowForward` → use `Icons.AutoMirrored.Filled.ArrowForward`

---

## Summary

ZylForge Tutorial is a **complete, buildable, installable Android app** with:
- 16 screens across 5 navigation tabs
- 10-course, 20-lesson engineering CAD curriculum
- 7 question types with animated feedback
- Gamification (XP, 10 levels, 17 badges, streaks) with 3 animation overlays
- AI tutor (offline keyword router + online LLM support)
- 3D viewport (Three.js, 23 operations listed)
- 15-material engineering database
- 6-theme × 2-mode visual system
- HMAC-signed security and governance audit trail
- 3-tier subscription with feature gating
- Persistent progress and gamification via DataStore
- Self-signed release APK ready for installation

**The app is ready for device testing. Install the signed APK and work through the human steps in section 13 to prepare for public release.**

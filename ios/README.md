# ZylForge Education — iOS Client

> Native iOS education client for the ZylForge engineering education platform.

## Overview

ZylForge Education for iOS is a native Swift/SwiftUI application that delivers structured engineering education content. It shares the same JSON content contract as the Android client, ensuring cross-platform consistency.

**Bundle Identifier:** `com.zylvex.education`
**Minimum iOS:** 16.0
**Architecture:** Native Swift/SwiftUI (not KMP, Flutter, or React Native)

## Build Status

**iOS BUILD/RUNTIME: NOT YET VERIFIED.**

This source was authored on a Windows machine without Xcode. All Swift code follows Apple conventions and is designed to compile and run correctly, but has not been compiled or tested. See [MACOS_BUILD_COMMISSIONING.md](../docs/ios/MACOS_BUILD_COMMISSIONING.md) for the exact steps to verify on a Mac.

## Project Structure

```
ZylForgeEducation/
├── App/                          # App entry point and global state
│   ├── ZylForgeEducationApp.swift
│   └── AppState.swift
├── Presentation/
│   ├── Navigation/
│   │   └── AppTabView.swift      # 5-tab navigation
│   ├── Screens/
│   │   ├── HomeScreen.swift
│   │   ├── LearnScreen.swift     # Path → Course → Module → Lesson
│   │   ├── PracticeScreen.swift
│   │   ├── ProjectsScreen.swift
│   │   ├── ProfileScreen.swift
│   │   └── SettingsScreen.swift
│   ├── Lesson/
│   │   ├── LessonDetailScreen.swift
│   │   ├── SectionRenderer.swift  # Renders Text/Reference/Demo/Exercise/Quiz
│   │   └── QuizSectionView.swift  # Interactive quiz with scoring
│   └── Components/
│       ├── ThreeViewport.swift    # WKWebView + Three.js
│       └── MarkdownView.swift     # AttributedString markdown
├── Domain/Education/
│   ├── ContentSchema.swift        # Codable domain models
│   ├── ContentValidator.swift     # Package integrity validation
│   └── ProgressTracker.swift      # Learner progress state
├── Data/
│   ├── ContentLoader.swift        # JSON loading from bundle
│   ├── ContentRepository.swift    # Cached content access
│   └── LocalProgressStore.swift   # JSON persistence in Documents
├── Platform/Security/
│   └── SecurityBoundary.swift     # Security model, Keychain stubs
├── Theme/
│   ├── ZylForgeColors.swift       # Zinc + Teal palette
│   ├── ZylForgeTypography.swift   # Dynamic Type support
│   └── ZylForgeTheme.swift        # Design tokens, light/dark mode
├── Resources/
│   ├── Assets.xcassets/           # Colors (ZfTeal, ZfBackground), AppIcon
│   ├── Localizable.strings        # Externalized English strings
│   └── Info.plist                 # Bundle configuration
└── ZylForgeEducationTests/
    ├── ContentSchemaTests.swift
    ├── ContentLoaderTests.swift
    ├── ContentValidatorTests.swift
    └── ProgressTrackerTests.swift
```

## Content

All learning content is bundled as JSON files in `content/`. The content contract is defined in `SharedContentSchema.json` and is shared with the Android client.

**Hierarchy:** LearningPath → Course → Module → Lesson → Section (Text | Reference | Demonstration | Exercise | Quiz)

**Initial content:** CAD Fundamentals path with 3 courses, 6 modules, 3 lessons.

## Architecture

| Layer | Responsibility |
|---|---|
| **Presentation** | SwiftUI views, navigation, theming |
| **Domain** | Content models, validation, progress tracking |
| **Data** | JSON loading, caching, persistence |
| **Platform** | Security boundary, Keychain stubs |

**Storage strategy:**
- Preferences/theme → `UserDefaults`
- Learning progress → JSON file in Documents directory
- Content → Bundle resources (read-only)
- Future credentials → Keychain (stubs only)

## Navigation

5-tab education IA:
1. **Home** — Welcome, continue learning, recent activity
2. **Learn** — Browse paths → courses → modules → lessons
3. **Practice** — Exercises and interactive playground
4. **Projects** — Project-based learning (placeholder)
5. **Profile** — Progress summary, settings access

## Design System

- **Colors:** ZfTeal (#00D4C8), ZfZinc scale (50–950), semantic light/dark mode
- **Typography:** System rounded, Dynamic Type support
- **Spacing:** 4/8/16/24/32pt scale
- **Corner radius:** 8/12/16pt scale
- **Accessibility:** VoiceOver labels, 44pt minimum touch targets, Reduce Motion respect

## Security Model

- No embedded secrets, API keys, or tokens
- No authentication (app boots straight in)
- No network requests
- WKWebView restricted to file:// navigation only
- Keychain stubs for future token storage
- Data Protection: `NSFileProtectionCompleteUntilFirstUserAuthentication`

## Building (macOS Required)

1. Open `ZylForgeEducation.xcodeproj` in Xcode 15+
2. Select a simulator (iPhone 15 or later)
3. Build and run (⌘R)
4. See [MACOS_BUILD_COMMISSIONING.md](../docs/ios/MACOS_BUILD_COMMISSIONING.md) for detailed steps

## Testing

4 test files covering:
- **ContentSchemaTests** — Codable round-trip for all content types
- **ContentLoaderTests** — JSON loading success and error paths
- **ContentValidatorTests** — Validation rules (duplicates, broken refs, missing fields)
- **ProgressTrackerTests** — Progress save/load/reset/queries

Run with ⌘U in Xcode.

## Documentation

| Document | Description |
|---|---|
| [IOS_ARCHITECTURE.md](../docs/ios/IOS_ARCHITECTURE.md) | Layer diagram, storage, navigation |
| [IOS_TECHNOLOGY_DECISION.md](../docs/ios/IOS_TECHNOLOGY_DECISION.md) | ADR: Swift/SwiftUI over KMP |
| [SHARED_EDUCATION_CONTRACT.md](../docs/ios/SHARED_EDUCATION_CONTRACT.md) | JSON content contract spec |
| [IOS_SECURITY_MODEL.md](../docs/ios/IOS_SECURITY_MODEL.md) | Security boundary documentation |
| [APP_STORE_READINESS.md](../docs/ios/APP_STORE_READINESS.md) | Privacy manifest, signing, review |
| [MACOS_BUILD_COMMISSIONING.md](../docs/ios/MACOS_BUILD_COMMISSIONING.md) | Mac setup and build procedure |
| [IOS_ACCEPTANCE_TEST.md](../docs/ios/IOS_ACCEPTANCE_TEST.md) | 27-test acceptance matrix |

## What's NOT Built

Per the foundation directive:
- Production authentication
- Cloud infrastructure or sync
- Payments/StoreKit
- Institution backend
- Real kernel integration
- Social features

## License

Proprietary — Zylvex Technologies

# ZylForge Education — iOS Architecture

**Version:** 1.0 (2026-09-10)
**Status:** Architecture document — source authored, NOT YET COMPILED
**Build Status:** iOS BUILD/RUNTIME: NOT YET VERIFIED

---

## 1. Overview

ZylForge Education for iOS is a native Swift/SwiftUI application that delivers engineering education content. It shares the same semantic content contract as the Android client — the same JSON content files, the same domain model, the same learning hierarchy.

The iOS app teaches. It does not replicate the ZylForge OS engineering kernel.

---

## 2. Layer Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Presentation Layer                                         │
│  SwiftUI views, navigation, view models, theme              │
├─────────────────────────────────────────────────────────────┤
│  Domain Layer                                               │
│  Content models, validation, progress tracking              │
├─────────────────────────────────────────────────────────────┤
│  Data Layer                                                 │
│  Content loading, local persistence, repository pattern     │
├─────────────────────────────────────────────────────────────┤
│  Platform Layer                                             │
│  Security boundaries, accessibility, Keychain stubs         │
└─────────────────────────────────────────────────────────────┘
```

### 2.1 Presentation Layer

**Responsibility:** Renders UI, handles user interaction, manages navigation state.

**Contents:**
- `App/` — Application entry point and global state
- `Presentation/Navigation/` — Tab-based navigation (5 tabs)
- `Presentation/Screens/` — Top-level screens (Home, Learn, Practice, Projects, Profile, Settings)
- `Presentation/Lesson/` — Lesson detail view, section renderer, quiz interaction
- `Presentation/Components/` — Reusable components (ThreeViewport, MarkdownView)
- `Theme/` — Colors, typography, theme configuration

**Dependencies:** Domain layer only. Never imports Data or Platform directly.

### 2.2 Domain Layer

**Responsibility:** Defines the content contract, validation rules, and progress model.

**Contents:**
- `ContentSchema.swift` — All content types (LearningPath, Course, Module, Lesson, Section, Question, Assessment, Competency)
- `ContentValidator.swift` — Validates content packages for integrity
- `ProgressTracker.swift` — Tracks learner progress through the hierarchy

**Dependencies:** Foundation only. No SwiftUI, no UIKit, no platform imports. This layer is portable to any Apple platform.

### 2.3 Data Layer

**Responsibility:** Loads content from the bundle, persists progress to disk, provides cached access.

**Contents:**
- `ContentLoader.swift` — JSON decoding from bundle resources
- `ContentRepository.swift` — Cached content access with validation
- `LocalProgressStore.swift` — File-based progress persistence

**Dependencies:** Domain layer. Uses Foundation for file I/O and JSON processing.

### 2.4 Platform Layer

**Responsibility:** Platform-specific concerns — security, accessibility, future authentication.

**Contents:**
- `SecurityBoundary.swift` — Documents security policy, Keychain stubs

**Dependencies:** Foundation, Security framework (future).

---

## 3. Navigation Architecture

The app uses a 5-tab `TabView` with a `NavigationStack` per tab.

```
TabView
├── Home (NavigationStack)
│   └── HomeScreen → LearnScreen → LessonDetailScreen
├── Learn (NavigationStack)
│   └── LearnScreen → CourseDetail → ModuleDetail → LessonDetailScreen
├── Practice (NavigationStack)
│   └── PracticeScreen → ExerciseDetail
├── Projects (NavigationStack)
│   └── ProjectsScreen (placeholder)
└── Profile (NavigationStack)
    └── ProfileScreen → SettingsScreen
```

### Tab Responsibilities

| Tab | Screen | Purpose |
|---|---|---|
| Home | HomeScreen | Welcome message, continue learning card, path overview |
| Learn | LearnScreen | Hierarchical browse: Path → Course → Module → Lesson |
| Practice | PracticeScreen | Exercises and interactive playground |
| Projects | ProjectsScreen | Project-based learning (future) |
| Profile | ProfileScreen | Progress summary, settings access |

Settings is accessed from Profile, not a top-level tab. This follows the Education information architecture rather than the legacy Android tutorial layout.

---

## 4. Storage Decisions

| Data Type | Storage Mechanism | Location | Backup | Security |
|---|---|---|---|---|
| Preferences (theme, units) | `UserDefaults` | App sandbox | Included in device backup | None needed |
| Learning progress | JSON file | Documents directory | Included in device backup | None needed |
| Content (lessons, courses) | Bundle resources | App bundle | N/A (read-only) | None needed |
| Future auth tokens | Keychain | Secure enclave | Not in backup | Hardware-backed |
| Future sensitive data | Data Protection | App sandbox | Configurable | File-level encryption |

### 4.1 Why UserDefaults for Preferences

Preferences are simple key-value pairs (theme mode, unit system, onboarding state). UserDefaults is the standard Apple mechanism for this. No security concerns — these are not sensitive.

### 4.2 Why JSON File for Progress

Learning progress is structured data (completion states, quiz scores, timestamps). A JSON file in the Documents directory:
- Supports structured queries
- Is included in device backup
- Can be exported/imported in the future
- Is human-readable for debugging

### 4.3 Why Bundle for Content

Content is read-only and ships with the app. Bundle resources:
- Cannot be modified by the user
- Are code-signed by Apple
- Are the standard mechanism for static resources
- Future content updates will use downloaded packages in Library/Application Support

### 4.4 Keychain for Future Tokens

Authentication tokens, when implemented, will use the iOS Keychain:
- Hardware-backed encryption on devices with Secure Enclave
- Not included in unencrypted backups
- Survives app updates
- Standard Apple recommendation

**No secrets are stored in UserDefaults or plist files.**

---

## 5. 3D Viewport

The Engineering Playground uses a `WKWebView` to render Three.js geometry. This is the same approach as Android's `ThreeViewport` composable.

### Architecture

```
SwiftUI View
  └── WKWebView
       └── viewport.html
            └── three.min.js
                 └── Three.js scene
```

### Communication

Swift → JavaScript: `webView.evaluateJavaScript("zfSetOperation('Box')")`
JavaScript → Swift: `WKScriptMessageHandler` (future, for interaction events)

### Security

- JavaScript is enabled ONLY for the viewport view
- File access is disabled (`allowFileAccessFromFileURLs: false`)
- Network access is disabled (`allowsInlineMediaPlayback: false`)
- The viewport HTML and JS are bundled resources (code-signed)

### Classification

All 3D viewport activities display their classification:
- **THREE_JS_GEOMETRY_PREVIEW** — Real Three.js mesh construction (NOT authoritative engineering geometry)
- **EDUCATIONAL_VISUALIZATION** — Conceptual demonstration (not engineering geometry)
- **KERNEL-VALIDATED RESULT** — Reserved for future genuine kernel validation

The iOS app NEVER claims to have OpenCASCADE, cadrum, or any B-rep geometry engine.

---

## 6. Offline-First Architecture

The app operates entirely offline. No network connection is required.

### Bundled Content

All learning content ships in the app bundle:
- `content/path.json` — Learning path definitions
- `content/courses.json` — Course definitions
- `content/modules.json` — Module definitions
- `content/lessons/*.json` — Lesson content with sections
- `content/assessments.json` — Assessment definitions
- `content/competencies.json` — Competency definitions

### Local Progress

All progress is stored locally:
- Lesson completion states
- Section completion states
- Quiz scores and answers
- Time spent tracking

### Future Cloud Sync (NOT IMPLEMENTED)

When cloud sync is implemented:
- Progress will sync via a pending action queue
- Conflict resolution: last-write-wins for progress, immutable for submissions
- Bandwidth: delta sync, compressed packages
- Requires authentication (not implemented)

---

## 7. Accessibility Architecture

Accessibility is production functionality, not an afterthought.

### VoiceOver

- All interactive elements have accessibility labels
- All images have accessibility descriptions
- Navigation order follows logical reading order
- Quiz questions are fully navigable by VoiceOver
- Progress information is announced on focus

### Dynamic Type

- All text uses system font styles (`.body`, `.headline`, etc.)
- Custom text styles are defined in `ZylForgeTypography.swift` and respect Dynamic Type
- Layout adapts to larger text sizes
- No truncated text at any supported size

### Contrast

- All text meets WCAG AA contrast ratios (4.5:1 for normal text, 3:1 for large text)
- Colors are tested in both light and dark mode
- Information is never conveyed by color alone

### Touch Targets

- All interactive elements have minimum 44×44pt touch targets
- Spacing between targets prevents accidental taps

### Reduce Motion

- Animations respect the `Reduce Motion` accessibility setting
- Essential information is never conveyed through animation alone

### Orientation

- iPhone: Portrait default, landscape supported
- iPad: All orientations supported with adaptive layout

---

## 8. Internationalization

### String Externalization

All user-facing strings are externalized from day one:
- `Localizable.strings` — English strings
- `String(localized:)` — SwiftUI string localization
- `LocalizedStringKey` — SwiftUI view strings

### Units

- SI (metric) is the default unit system
- Future Imperial selection will be possible without corrupting underlying values
- Formatted strings are never stored as canonical numerical values
- All internal calculations use SI units

### Future Localization

Architecture supports:
- RTL layouts (SwiftUI handles automatically with leading/trailing)
- Multiple languages via `.lproj` directories
- Locale-aware number and date formatting
- Engineering terminology glossaries per language

---

## 9. Design System

### Color Palette

| Token | Light | Dark | Usage |
|---|---|---|---|
| ZfTeal | #00D4C8 | #00D4C8 | Primary accent |
| ZfBackground | #FFFFFF | #09090B | Screen background |
| ZfSurface | #FAFAFAFA | #18181B | Card/section background |
| ZfOnBackground | #18181B | #FAFAFA | Primary text |
| ZfOnSurface | #3F3F46 | #D4D4D8 | Secondary text |
| ZfBorder | #E4E4E7 | #27272A | Dividers, borders |

### Typography

| Style | Font | Weight | Usage |
|---|---|---|---|
| Large Title | System Rounded | Bold | Screen titles |
| Title | System Rounded | Semibold | Section headers |
| Headline | System | Semibold | Card titles |
| Body | System | Regular | Paragraph text |
| Callout | System | Regular | Secondary text |
| Caption | System | Regular | Labels, metadata |

### Spacing

| Token | Value | Usage |
|---|---|---|
| xs | 4pt | Tight spacing |
| sm | 8pt | Component internal spacing |
| md | 16pt | Standard spacing |
| lg | 24pt | Section spacing |
| xl | 32pt | Screen margins |

### Corner Radius

| Token | Value | Usage |
|---|---|---|
| small | 8pt | Buttons, chips |
| medium | 12pt | Cards |
| large | 16pt | Large containers |

---

## 10. Testing Architecture

### Unit Tests

- `ContentSchemaTests` — Codable round-trip for all content types
- `ContentLoaderTests` — JSON loading success and error paths
- `ContentValidatorTests` — Validation rules
- `ProgressTrackerTests` — Progress persistence

### NOT YET VERIFIED

The following require macOS/Xcode:
- Swift compilation
- iOS Simulator execution
- On-device testing
- Accessibility audit
- Performance profiling

See `IOS_ACCEPTANCE_TEST.md` for the complete test matrix.

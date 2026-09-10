# ZylForge Education — macOS Build Commissioning

**Version:** 1.1 (2026-09-10)
**Status:** Procedure — NOT YET EXECUTED

**Current classification:** SOURCE IMPLEMENTATION — NOT YET COMPILED/VERIFIED ON iOS

---

## 1. Purpose

This document provides the exact steps to set up a macOS build environment for the ZylForge Education iOS app. The current development machine is Windows11 with no Xcode/Swift toolchain. This procedure enables compilation and testing on a Mac.

---

## 2. Prerequisites

### Hardware

| Option | Cost | Notes |
|---|---|---|
| Mac mini (M2) | ~$599 | Illustrative. Check current pricing. |
| MacBook Air (M2) | ~$999 | Illustrative. Check current pricing. |
| Mac Studio (M2 Max) | ~$1,999 | Illustrative. Overkill for this project. |
| Cloud Mac (MacStadium, AWS) | Varies | Check current provider pricing. |
| GitHub Actions macOS runner | Varies | First diagnostic run is cheapest option. Check current GitHub pricing. |

### Software

| Requirement | Version | Notes |
|---|---|---|
| macOS |13.0+ (Ventura) | Required for Xcode15+ |
| Xcode |15.0+ | Includes iOS16+ SDK, Swift5.9 |
| Apple Developer Account | Active | $99/year. Required for TestFlight/App Store. |
| Git |2.30+ | Pre-installed on macOS |

### Apple Developer Account Setup

1. Go to developer.apple.com
2. Sign in with Apple ID
3. Enroll in Apple Developer Program ($99/year)
4. Wait for enrollment approval (usually instant for individuals, may take days for organizations)

---

## 3. Step-by-Step Commissioning

### Step 1: Clone the Repository

```bash
# Open Terminal
cd ~/Projects
git clone <repository-url> zylforge-mr
cd zylforge-mr
```

### Step 2: Open the Xcode Project

```bash
# Open the project
open ios/ZylForgeEducation/ZylForgeEducation.xcodeproj
```

If the project file needs regeneration (it was authored on Windows without Xcode and is the highest-risk artifact):

1. Open Xcode
2. File → New → Project
3. Choose "App" under iOS
4. Product Name: `ZylForgeEducation`
5. Team: [Select your team]
6. Organization Identifier: `com.zylvex`
7. Bundle Identifier: `com.zylvex.education`
8. Interface: SwiftUI
9. Language: Swift
10. Minimum Deployment: iOS16.0
11. Save to `ios/ZylForgeEducation/`
12. Replace the generated files with the authored Swift files
13. **Commit the regenerated `.xcodeproj` to Git** — it must build reproducibly on another Mac/CI

### Step 3: Configure Signing

1. In Xcode, select the project in the navigator
2. Select the `ZylForgeEducation` target
3. Go to "Signing & Capabilities" tab
4. Check "Automatically manage signing"
5. Team: [Select your Apple Developer team]
6. Bundle Identifier: `com.zylvex.education`
7. Xcode will create the provisioning profile automatically

### Step 4: Add Content Files

The content JSON files need to be added to the Xcode project:

1. In Xcode, right-click on the project navigator
2. "Add Files to ZylForgeEducation..."
3. Navigate to `ios/content/`
4. Select the `content` folder
5. Check "Copy items if needed" → NO (files are already in the repo)
6. Check "Create folder references"
7. Add to target: ZylForgeEducation

### Step 5: Select a Simulator

1. In Xcode's toolbar, click the device selector
2. Choose a simulator:
   - iPhone15 Pro (recommended for testing)
   - iPad Pro (12.9-inch) (for iPad testing)
3. If simulators are not installed:
   - Window → Devices and Simulators
   - Simulators tab
   - Click "+" to add simulators
   - Download iOS16+ simulator runtime if needed

### Step 6: Build

1. Press `Cmd+B` or Product → Build
2. Wait for compilation
3. Fix any compilation errors (expected: the Swift code was authored without a compiler)

**Expected issues:**
- Missing imports (add `import SwiftUI`, `import WebKit`, etc.)
- Type mismatches (Swift and Kotlin have subtle differences)
- JSON key decoding strategy (ensure `CodingKeys` match JSON field names)

### Step 7: Run

1. Press `Cmd+R` or Product → Run
2. The simulator should launch and show the app
3. Verify:
   - App launches without crash
   -5 tabs are visible
   - Content loads (lessons appear in Learn tab)
   - Navigation works (tap through hierarchy)
   - Quiz interaction works
   -3D viewport renders (if WebView HTML is correct)

### Step 8: Run Tests

1. Press `Cmd+U` or Product → Test
2. All tests should pass
3. If tests fail:
   - Check test output in the console
   - Fix the test or the code
   - Re-run

### Step 9: Accessibility Audit

1. Open Accessibility Inspector (Xcode → Open Developer Tool → Accessibility Inspector)
2. Connect to the running simulator
3. Run audit on each screen
4. Fix any issues:
   - Missing accessibility labels
   - Insufficient contrast
   - Touch targets too small

---

## 4. Common Issues and Fixes

### Issue: "No such module 'SwiftUI'"

**Cause:** Deployment target too low or Xcode version too old.
**Fix:** Set minimum deployment target to iOS16.0 in the target settings.

### Issue: "Cannot find type 'LearningPath' in scope"

**Cause:** Swift files not added to the target.
**Fix:** Select the file in Xcode, open File Inspector, check "Target Membership" → ZylForgeEducation.

### Issue: "KeyNotFound" JSON decoding error

**Cause:** JSON field names don't match Swift `CodingKeys`.
**Fix:** Check the JSON file and the Swift struct's `CodingKeys` enum. Use `keyDecodingStrategy = .convertFromSnakeCase` if needed.

### Issue: WebView shows blank

**Cause:** HTML/JS files not in the bundle.
**Fix:** Ensure `viewport.html` and `three.min.js` are added to the target with "Copy Bundle Resources".

### Issue: Tests fail with "file not found"

**Cause:** Content JSON files not in the test bundle.
**Fix:** Add content files to the test target, or use `Bundle(for: type(of: self))` in tests.

---

## 5. CI/CD Setup (GitHub Actions)

### Diagnostic-First Approach

The first CI run should be **diagnostic only** — discover the runner environment before attempting compilation. Do NOT pin Xcode paths or simulator versions until the runner proves they exist.

### Step 1: Diagnostic Workflow

```yaml
name: iOS Commissioning — Diagnostic

on:
  workflow_dispatch:

jobs:
  diagnose:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v4

      - name: Runner environment
        run: |
          echo "=== macOS version ==="
          sw_vers
          echo ""
          echo "=== Xcode version ==="
          xcodebuild -version
          echo ""
          echo "=== Xcode path ==="
          xcode-select -p
          echo ""
          echo "=== Available Xcode installations ==="
          ls /Applications/Xcode*.app 2>/dev/null || echo "None found"
          echo ""
          echo "=== Available simulators ==="
          xcrun simctl list devices available
          echo ""
          echo "=== Available SDKs ==="
          xcodebuild -showsdks
          echo ""
          echo "=== Project structure ==="
          find ios/ -name "*.swift" | head -30
          echo ""
          echo "=== Project file check ==="
          ls -la ios/ZylForgeEducation/ZylForgeEducation.xcodeproj/ 2>/dev/null || echo "No .xcodeproj found"

      - name: Attempt project listing
        run: |
          xcodebuild -list \
            -project ios/ZylForgeEducation/ZylForgeEducation.xcodeproj \
            2>&1 || echo "Project listing failed — may need regeneration"
```

### Step 2: Build Workflow (after diagnostic confirms environment)

**Do not activate until diagnostic run completes and returns evidence.**

The build workflow must be constructed from the diagnostic output. The `xcodebuild -destination` string must use verified values from `xcrun simctl list devices available` — specifically the device `id` (UDID), not a guessed name. Raw `simctl` output is NOT a valid destination string.

Construction rules (from diagnostic evidence, not assumption):
1. Parse `xcrun simctl list devices available` to find an available iPhone simulator
2. Use `id=<UDID>` in the destination string, not `name=<guessed name>`
3. Use the Xcode path confirmed by `xcode-select -p`
4. Use the SDK version confirmed by `xcodebuild -showsdks`

**Do not write or activate this workflow until the diagnostic run provides the exact values.**

### Cost (illustrative, not authoritative)

- GitHub Actions macOS runners: pricing varies by repo visibility and plan
- A typical build + test takes ~5-10 minutes
- Check current GitHub pricing before relying on free tier

---

## 6. Physical Device Testing

### Requirements

- Physical iPhone/iPad with iOS16+
- USB cable to connect to Mac
- Apple Developer account (for signing)

### Steps

1. Connect device via USB
2. In Xcode, select the device in the device selector
3. If it's the first time:
   - Xcode will prompt to enable developer mode on the device
   - Go to Settings → Privacy & Security → Developer Mode on the device
   - Restart device if prompted
4. Build and run (Cmd+R)
5. On the device, go to Settings → General → VPN & Device Management
6. Trust the developer certificate

### Testing Checklist

- [ ] App launches
- [ ] All5 tabs work
- [ ] Content loads correctly
- [ ] Touch interactions feel correct
- [ ] Scrolling is smooth
- [ ] Quiz interaction works
- [ ]3D viewport renders
- [ ] VoiceOver reads all elements
- [ ] Dynamic Type scales correctly
- [ ] Light/dark mode works
- [ ] Orientation changes work
- [ ] App doesn't crash on background/foreground

---

## 7. Troubleshooting

### Xcode Won't Open the Project

- Ensure you're opening `.xcodeproj`, not `.xcworkspace`
- If the project was authored on Windows, you may need to recreate it in Xcode (see Step2)

### Simulator Won't Launch

- Check that the simulator runtime is installed (Xcode → Settings → Platforms)
- Try resetting the simulator (Device → Erase All Content and Settings)
- Restart Xcode

### Build Succeeds but App Crashes on Launch

- Check the console for crash logs
- Common cause: missing content files in the bundle
- Check that `content/` folder is included in "Copy Bundle Resources"

### Tests Pass Locally but Fail in CI

- Check that content files are in the test bundle
- Ensure CI uses the same Xcode version
- Check for hardcoded paths in tests

---

## 8. Commissioning Checklist

- [ ] Mac acquired (physical or cloud)
- [ ] macOS13+ installed
- [ ] Xcode15+ installed
- [ ] Apple Developer account enrolled
- [ ] Repository cloned
- [ ] Xcode project opens
- [ ] Signing configured
- [ ] Content files added to bundle
- [ ] Simulator selected
- [ ] Build succeeds
- [ ] App launches in simulator
- [ ] All5 tabs work
- [ ] Content loads
- [ ] Tests pass
- [ ] Accessibility audit clean
- [ ] Physical device tested (if available)
- [ ] CI/CD configured (if using GitHub Actions)

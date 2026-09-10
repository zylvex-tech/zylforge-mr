# ZylForge Education — App Store Readiness

**Version:** 1.0 (2026-09-10)
**Status:** Preparation document — NOT YET SUBMITTED

---

## 1. Current Readiness Status

| Requirement | Status | Notes |
|---|---|---|
| App builds | NOT YET VERIFIED | Requires macOS/Xcode |
| App runs in Simulator | NOT YET VERIFIED | Requires macOS/Xcode |
| App runs on device | NOT YET VERIFIED | Requires physical device |
| Privacy manifest | Defined (this doc) | Needs Xcode integration |
| App Privacy labels | Defined (this doc) | Needs App Store Connect |
| Age rating | Defined (this doc) | 4+ |
| Screenshots | NOT YET CREATED | Requires Simulator/device |
| App description | NOT YET WRITTEN | Needs marketing copy |
| TestFlight | NOT YET CONFIGURED | Requires Apple Developer account |
| App Store review | NOT YET SUBMITTED | Requires all above |

---

## 2. Bundle Identifier

**Proposed:** `com.zylvex.education`

This aligns with the ZylForge brand. The Android app uses `com.zylvex.zylforgetutorial` (legacy tutorial naming).

**Requirements:**
- Register in Apple Developer account
- Create App ID in developer.apple.com
- Configure capabilities (none currently needed)
- Create provisioning profile for development
- Create provisioning profile for distribution

---

## 3. Privacy Manifest

### NSPrivacyTracking
```xml
<key>NSPrivacyTracking</key>
<false/>
```
The app does not track users across apps or websites.

### NSPrivacyTrackingDomains
```xml
<key>NSPrivacyTrackingDomains</key>
<array/>
```
No tracking domains.

### NSPrivacyCollectedDataTypes
```xml
<key>NSPrivacyCollectedDataTypes</key>
<array/>
```
No data is collected.

### NSPrivacyAccessedAPITypes
```xml
<key>NSPrivacyAccessedAPITypes</key>
<array/>
```
No required reason APIs are used.

---

## 4. App Privacy Labels

### App Store Connect Configuration

| Category | Selection |
|---|---|
| Data Collection | No, we do not collect data from this app |
| Tracking | No, we do not use data for tracking purposes |
| Third-Party SDKs | None |

### Privacy Label Summary

**Data Not Collected**

This app does not collect any data. All learning content is bundled with the app. All progress is stored locally on the device. No data is transmitted to external servers.

---

## 5. Age Rating

**Rating:** 4+

**Questionnaire answers:**
| Question | Answer |
|---|---|
| Cartoon or Fantasy Violence | No |
| Realistic Violence | No |
| Sexual Content or Nudity | No |
| Profanity or Crude Humor | No |
| Alcohol, Tobacco, or Drug Use | No |
| Simulated Gambling | No |
| Horror/Fear Themes | No |
| Medical/Treatment Information | No |
| Mature/Suggestive Themes | No |
| Unrestricted Web Access | No |

The app contains only educational engineering content. No objectionable material.

---

## 6. App Store Metadata

### App Name
**ZylForge Education**

### Subtitle (30 characters max)
**Engineering Education Platform**

### Description (4000 characters max)
*To be written by marketing.* Key points:
- Practical, project-based engineering education
- Learn CAD fundamentals, geometry, and modelling
- Interactive3D demonstrations
- Offline-first — learn anywhere
- Quiz-based assessments
- Professional competency tracking

### Keywords (100 characters max)
`engineering, education, CAD, 3D modelling, mechanical, learning, courses, geometry, design, technical`

### Category
**Primary:** Education
**Secondary:** Engineering

### Pricing
**Free** (currently all content is free; future Individual tier not implemented)

---

## 7. Screenshots Required

| Device | Sizes | Orientation |
|---|---|---|
| iPhone6.7" (15 Pro Max) | 1290 × 2796 | Portrait |
| iPhone6.5" (14 Plus) | 1284 × 2778 | Portrait |
| iPhone5.5" (SE) | 1242 × 2208 | Portrait |
| iPad Pro 12.9" | 2048 × 2732 | Portrait |
| iPad Pro 12.9" | 2732 × 2048 | Landscape |

**Screenshot content suggestions:**
1. Home screen with learning path overview
2. Lesson detail with text content
3. 3D viewport demonstration
4. Quiz interaction
5. Progress/profile screen

---

## 8. TestFlight Preparation

### Prerequisites
- Apple Developer account ($99/year)
- App Store Connect access
- Xcode with valid signing

### Process
1. Archive the app in Xcode (Product → Archive)
2. Upload to App Store Connect
3. Add internal testers (up to100)
4. Add external testers (up to10,000, requires Beta App Review)
5. Distribute builds
6. Collect feedback
7. Iterate

### Build Numbering
- Use auto-incrementing build numbers
- Version string: semantic versioning (e.g., "1.0.0")
- Build string: incrementing integer (e.g., "1", "2", "3")

---

## 9. App Store Review Guidelines

### Key Guidelines

| Guideline | Compliance |
|---|---|
| 1.1 — Objectionable Content | Compliant — educational content only |
| 2.3 — Accurate Metadata | Compliant — descriptions match functionality |
| 2.5 — Software Requirements | Compliant — iOS16+ only |
| 3.1.1 — In-App Purchase | N/A — no purchases currently |
| 4.0 — Design | Compliant — native SwiftUI, follows HIG |
| 5.1.1 — Data Collection | Compliant — no data collected |
| 5.1.2 — Data Use | Compliant — no data used |
| 5.1.3 — Health & HealthKit | N/A |
| 5.6 — Developer Code of Conduct | Compliant |

### Potential Review Issues

| Issue | Risk | Mitigation |
|---|---|---|
| App appears "empty" | Medium | Ensure3 lessons are substantive and complete |
| No internet functionality | Low | Offline-first is a valid design choice |
| Placeholder screens | Medium | Projects screen has "coming soon" — may need to remove or disable |
| WebView usage | Low | Three.js viewport is educational, not a browser |

---

## 10. Signing Requirements

### Development

| Requirement | Value |
|---|---|
| Certificate type | Apple Development |
| Provisioning profile | Development |
| Team | [To be configured] |
| Devices | Registered test devices |

### TestFlight / Ad Hoc

| Requirement | Value |
|---|---|
| Certificate type | Apple Distribution |
| Provisioning profile | Ad Hoc or App Store |
| Team | [To be configured] |
| Devices | Up to100 registered devices |

### App Store Distribution

| Requirement | Value |
|---|---|
| Certificate type | Apple Distribution |
| Provisioning profile | App Store |
| Team | [To be configured] |
| Review | Apple App Review |

---

## 11. Future Considerations (NOT IMPLEMENTED)

### StoreKit (In-App Purchases)
When Individual tier is implemented:
- StoreKit2 for subscription management
- Entitlements independent of Apple product identifiers
- Backend receipt validation (not client-side)
- Price localization

### Sign in with Apple
When authentication is implemented:
- Required if app offers third-party sign-in
- Not required if ZylForge has its own auth system
- Must be offered alongside other sign-in methods

### Push Notifications
When justified:
- Assignment reminders (Institution tier)
- New content announcements
- Progress milestones
- Requires APNs configuration

### Crash Reporting
When approved:
- Firebase Crashlytics or similar
- Opt-in only
- No PII in crash reports
- Privacy manifest updated

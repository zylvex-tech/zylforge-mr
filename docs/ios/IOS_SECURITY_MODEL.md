# ZylForge Education — iOS Security Model

**Version:** 1.0 (2026-09-10)
**Status:** Specification — enforced by code review

---

## 1. Security Principles

1. **No embedded secrets.** No API keys, tokens, or credentials in the app bundle.
2. **No production credentials.** Development and production are separate.
3. **No logging sensitive data.** Authentication tokens are never logged.
4. **No unnecessary permissions.** The app requests only what it needs.
5. **Keychain for secrets.** Future tokens use iOS Keychain, never UserDefaults.
6. **Data Protection for sensitive files.** Future sensitive data uses Apple Data Protection classes.

---

## 2. Current Security State

The app operates in a **fully offline, no-authentication mode**. There are no secrets to protect because there are no secrets.

### What EXISTS

| Component | Security Measure |
|---|---|
| Content (lessons, courses) | Bundled in app bundle (code-signed by Apple) |
| User progress | JSON file in Documents directory (no sensitive data) |
| Preferences | UserDefaults (no sensitive data) |
| 3D viewport | WKWebView with JavaScript, file access disabled |

### What Does NOT Exist

- No authentication tokens
- No API keys
- No production credentials
- No user accounts
- No network requests
- No analytics
- No crash reporting

---

## 3. Bundle Security

### 3.1 No Embedded Secrets

The app bundle contains:
- Compiled Swift code (no hardcoded strings that are secrets)
- Content JSON files (public educational content)
- Three.js viewport HTML/JS (open-source library)
- Assets (images, colors)

The app bundle does NOT contain:
- API keys
- Encryption keys
- Authentication tokens
- Database credentials
- Service account credentials

**Verification:** Search the source for common secret patterns:
```bash
grep -r "api_key\|apiKey\|secret\|token\|password\|credential" ios/ZylForgeEducation/ --include="*.swift"
```

Expected result: No matches (except documentation references and Keychain stub method names).

### 3.2 Info.plist Restrictions

| Key | Value | Reason |
|---|---|---|
| NSAppTransportSecurity | Allow Arbitrary Loads = NO | No insecure HTTP |
| UIFileSharingEnabled | NO | No file sharing (future: YES for debug builds) |
| LSRequiresIPhoneOS | YES | iOS-only |
| UILaunchStoryboardName | LaunchScreen | Standard launch |

---

## 4. WKWebView Security

The3D viewport uses WKWebView. Security configuration:

```swift
let config = WKWebViewConfiguration()
config.preferences.javaScriptEnabled = true  // Required for Three.js
config.preferences.setValue(false, forKey: "allowFileAccessFromFileURLs")
config.setValue(false, forKey: "allowUniversalAccessFromFileURLs")
```

### What the WebView Can Do

- Execute JavaScript (Three.js rendering)
- Load bundled HTML/JS files
- Display 3D geometry

### What the WebView CANNOT Do

- Access files outside the bundle
- Make network requests (ATS disabled, no arbitrary loads)
- Access the camera or microphone
- Access user data
- Navigate to external URLs

---

## 5. Keychain Stubs

Future authentication will use the iOS Keychain. The `SecurityBoundary` class provides stub methods:

```swift
func storeToken(_ token: String, forKey key: String) throws
func retrieveToken(forKey key: String) throws -> String
func deleteToken(forKey key: String) throws
```

These methods currently throw `SecurityError.notImplemented`. When authentication is implemented:

- Tokens are stored with `kSecClassGenericPassword`
- Access control uses `kSecAttrAccessibleWhenUnlockedThisDeviceOnly`
- Tokens are not included in backups (`kSecAttrSynchronizable = false`)
- Biometric protection is optional (`SecAccessControl` with `.biometryCurrentSet`)

---

## 6. Data Protection Classes

Apple Data Protection provides file-level encryption tied to the device passcode.

| Data | Protection Class | When Accessible |
|---|---|---|
| Content (bundle) | Complete (always) | Always (code-signed) |
| Preferences | Complete (always) | Always |
| Progress | Complete until first unlock | After first unlock |
| Future tokens | Complete (Keychain) | When unlocked |
| Future credentials | Complete (Keychain) | When unlocked, biometric optional |

---

## 7. Network Security

### Current State: No Network Access

The app does not make any network requests. There is no networking code.

### Future State: When Cloud Sync is Added

| Requirement | Implementation |
|---|---|
| HTTPS only | App Transport Security (ATS) enforced |
| Certificate pinning | Optional, for high-security deployments |
| Token transmission | Bearer token in Authorization header |
| Token storage | Keychain |
| Request signing | HMAC-SHA256 (consistent with Android) |
| No sensitive data in URLs | All data in request body or headers |

---

## 8. Privacy

### Current Data Collection: None

The app collects no data. No analytics, no crash reporting, no telemetry.

### Privacy Manifest (future)

When the app is submitted to the App Store, the privacy manifest will declare:

```xml
<key>NSPrivacyTracking</key>
<false/>
<key>NSPrivacyTrackingDomains</key>
<array/>
<key>NSPrivacyCollectedDataTypes</key>
<array/>
```

### App Privacy Labels

The App Store privacy labels will indicate:
- Data Not Collected
- Not Used to Track You
- Not Linked to Your Identity

---

## 9. Threat Model

### Threats NOT Applicable (Current)

- Network interception: No network requests
- Token theft: No tokens
- API key exposure: No API keys
- Man-in-the-middle: No network requests
- Data exfiltration: No sensitive data

### Threats Applicable (Current)

| Threat | Mitigation |
|---|---|
| Jailbreak detection bypass | Not implemented (not needed for educational content) |
| Content tampering | Bundle is code-signed by Apple |
| Progress data loss | JSON file in Documents (included in backup) |
| Reverse engineering | Standard iOS code signing; no critical secrets to protect |

### Threats Future

| Threat | Mitigation (when applicable) |
|---|---|
| Token theft | Keychain with biometric protection |
| Cloud sync interception | HTTPS + HMAC signing |
| Credential stuffing | Rate limiting on backend |
| Session hijacking | Short-lived tokens, refresh rotation |

---

## 10. Security Review Checklist

Before any release:

- [ ] No API keys in source code
- [ ] No hardcoded credentials
- [ ] No secrets in Info.plist
- [ ] No secrets in Assets
- [ ] WKWebView file access disabled
- [ ] No network requests (or ATS enforced)
- [ ] No sensitive data in UserDefaults
- [ ] No sensitive data in logs
- [ ] Keychain items use appropriate protection class
- [ ] Privacy manifest is accurate
- [ ] App Privacy labels are accurate

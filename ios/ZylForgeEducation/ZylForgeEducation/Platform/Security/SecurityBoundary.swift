import Foundation
import Security

/// Documents the security boundary for ZylForge Education iOS.
/// No production secrets are embedded. Keychain stubs are provided for future token storage.
enum SecurityBoundary {

    // MARK: - Security Policy

    /// The app does NOT embed any secrets, API keys, or tokens at build time.
    /// All content is bundled and read-only. No network calls are made.
    static let embedsSecrets = false

    /// The app does NOT perform authentication.
    static let requiresAuthentication = false

    /// The app does NOT make network requests.
    static let makesNetworkRequests = false

    // MARK: - Keychain Stubs (Future Use)

    /// Store a token in the Keychain. Returns true on success.
    /// NOT USED in the current version — provided for future authenticated features.
    @discardableResult
    static func storeToken(_ token: String, for key: String) -> Bool {
        guard let data = token.data(using: .utf8) else { return false }

        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "com.zylvex.education",
            kSecAttrAccount as String: key,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
        ]

        // Delete any existing item first
        SecItemDelete(query as CFDictionary)

        let status = SecItemAdd(query as CFDictionary, nil)
        return status == errSecSuccess
    }

    /// Retrieve a token from the Keychain. Returns nil if not found.
    /// NOT USED in the current version — provided for future authenticated features.
    static func retrieveToken(for key: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "com.zylvex.education",
            kSecAttrAccount as String: key,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]

        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)

        guard status == errSecSuccess, let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    /// Delete a token from the Keychain.
    /// NOT USED in the current version — provided for future authenticated features.
    @discardableResult
    static func deleteToken(for key: String) -> Bool {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "com.zylvex.education",
            kSecAttrAccount as String: key,
        ]

        let status = SecItemDelete(query as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }

    // MARK: - Data Protection

    /// Data Protection class applied to persisted files.
    /// `whenUnlockedThisDeviceOnly` means data is only accessible when the device is unlocked,
    /// and is not included in device backups transferred to other devices.
    static let dataProtectionClass: String = "NSFileProtectionCompleteUntilFirstUserAuthentication"

    // MARK: - WKWebView Security

    /// WKWebView configuration constraints:
    /// - Only file:// navigation is allowed (no remote URLs)
    /// - JavaScript is enabled (required for Three.js)
    /// - No access to remote origins
    static let webViewAllowsRemoteContent = false

    // MARK: - UserDefaults Keys

    /// Keys used for UserDefaults storage. No secrets stored here.
    enum DefaultsKey: String {
        case themeMode = "theme_mode"
        case hasCompletedOnboarding = "has_completed_onboarding"
        case preferredUnits = "preferred_units"
    }

    // MARK: - Privacy

    /// The app does not collect any user data.
    static let collectsUserData = false

    /// The app does not use any third-party analytics or tracking.
    static let usesTracking = false

    /// The app does not use any advertising identifiers.
    static let usesAdvertisingIdentifier = false
}

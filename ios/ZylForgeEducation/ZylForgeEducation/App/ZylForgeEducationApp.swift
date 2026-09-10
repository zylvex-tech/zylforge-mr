import SwiftUI

// MARK: - App Entry Point

@main
struct ZylForgeEducationApp: App {
    @StateObject private var appState = AppState()
    @StateObject private var progressStore = LocalProgressStore.shared
    @StateObject private var contentRepository = ContentRepository.shared

    var body: some Scene {
        WindowGroup {
            AppTabView()
                .environmentObject(appState)
                .environmentObject(progressStore)
                .environmentObject(contentRepository)
                .preferredColorScheme(appState.themeMode.colorScheme)
                .onAppear {
                    contentRepository.loadIfNeeded()
                }
        }
    }
}

// MARK: - App State

/// Global application state.
@MainActor
final class AppState: ObservableObject {
    /// Current theme mode preference.
    @Published var themeMode: ZylForgeTheme.ThemeMode {
        didSet {
            UserDefaults.standard.set(themeMode.rawValue, forKey: "themeMode")
        }
    }

    /// Whether onboarding has been completed.
    @Published var hasCompletedOnboarding: Bool {
        didSet {
            UserDefaults.standard.set(hasCompletedOnboarding, forKey: "hasCompletedOnboarding")
        }
    }

    init() {
        let savedTheme = UserDefaults.standard.string(forKey: "themeMode") ?? "system"
        self.themeMode = ZylForgeTheme.ThemeMode(rawValue: savedTheme) ?? .system
        self.hasCompletedOnboarding = UserDefaults.standard.bool(forKey: "hasCompletedOnboarding")
    }

    /// Reset onboarding state (for testing).
    func resetOnboarding() {
        hasCompletedOnboarding = false
    }
}

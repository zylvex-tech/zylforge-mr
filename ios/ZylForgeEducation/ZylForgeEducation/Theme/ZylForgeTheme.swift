import SwiftUI

// MARK: - ZylForge Theme

/// Theme configuration and design tokens.
struct ZylForgeTheme {

    // MARK: - Corner Radius

    /// Small corner radius (8pt). Buttons, chips.
    static let cornerRadiusSmall: CGFloat = 8

    /// Medium corner radius (12pt). Cards.
    static let cornerRadiusMedium: CGFloat = 12

    /// Large corner radius (16pt). Large containers.
    static let cornerRadiusLarge: CGFloat = 16

    // MARK: - Spacing

    /// Extra small spacing (4pt). Tight spacing.
    static let spacingXs: CGFloat = 4

    /// Small spacing (8pt). Component internal spacing.
    static let spacingSm: CGFloat = 8

    /// Medium spacing (16pt). Standard spacing.
    static let spacingMd: CGFloat = 16

    /// Large spacing (24pt). Section spacing.
    static let spacingLg: CGFloat = 24

    /// Extra large spacing (32pt). Screen margins.
    static let spacingXl: CGFloat = 32

    // MARK: - Accent Color

    /// Primary accent color.
    static let accentColor = Color.zfTeal

    // MARK: - Theme Mode

    /// Theme mode preference.
    enum ThemeMode: String, CaseIterable {
        case system
        case light
        case dark

        var colorScheme: ColorScheme? {
            switch self {
            case .system: return nil
            case .light: return .light
            case .dark: return .dark
            }
        }
    }
}

// MARK: - Theme Environment

/// Environment key for theme mode.
struct ThemeModeKey: EnvironmentKey {
    static let defaultValue: ZylForgeTheme.ThemeMode = .system
}

extension EnvironmentValues {
    var themeMode: ZylForgeTheme.ThemeMode {
        get { self[ThemeModeKey.self] }
        set { self[ThemeModeKey.self] = newValue }
    }
}

// MARK: - Card Style

/// Standard card style for content sections.
struct ZylForgeCardStyle: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(ZylForgeTheme.spacingMd)
            .background(Color.zfSurface)
            .cornerRadius(ZylForgeTheme.cornerRadiusMedium)
            .overlay(
                RoundedRectangle(cornerRadius: ZylForgeTheme.cornerRadiusMedium)
                    .stroke(Color.zfBorder, lineWidth:1)
            )
    }
}

extension View {
    /// Apply the standard ZylForge card style.
    func zfCard() -> some View {
        modifier(ZylForgeCardStyle())
    }
}

// MARK: - Accent Button Style

/// Primary accent button style.
struct ZylForgeAccentButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(.body, weight: .semibold))
            .foregroundColor(.white)
            .padding(.horizontal, ZylForgeTheme.spacingLg)
            .padding(.vertical, ZylForgeTheme.spacingSm)
            .background(Color.zfTeal.opacity(configuration.isPressed ? 0.8 : 1.0))
            .cornerRadius(ZylForgeTheme.cornerRadiusSmall)
    }
}

extension ButtonStyle where Self == ZylForgeAccentButtonStyle {
    /// Primary accent button style.
    static var zfAccent: ZylForgeAccentButtonStyle { ZylForgeAccentButtonStyle() }
}

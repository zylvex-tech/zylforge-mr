import SwiftUI

// MARK: - ZylForge Color Palette

/// ZylForge brand colors. Matches Android's ZfTeal/ZfZinc palette.
extension Color {

    // MARK: - Primary Accent

    /// Primary teal accent. #00D4C8
    static let zfTeal = Color(red: 0/255, green: 212/255, blue: 200/255)

    // MARK: - Zinc Scale (Gray)

    /// Zinc-50. #FAFAFA
    static let zfZinc50 = Color(red: 250/255, green: 250/255, blue: 250/255)

    /// Zinc-100. #F4F4F5
    static let zfZinc100 = Color(red: 244/255, green: 244/255, blue: 245/255)

    /// Zinc-200. #E4E4E7
    static let zfZinc200 = Color(red: 228/255, green: 228/255, blue: 231/255)

    /// Zinc-300. #D4D4D8
    static let zfZinc300 = Color(red: 212/255, green: 212/255, blue: 216/255)

    /// Zinc-400. #A1A1AA
    static let zfZinc400 = Color(red: 161/255, green: 161/255, blue: 170/255)

    /// Zinc-500. #71717A
    static let zfZinc500 = Color(red: 113/255, green: 113/255, blue: 122/255)

    /// Zinc-600. #52525B
    static let zfZinc600 = Color(red: 82/255, green: 82/255, blue: 91/255)

    /// Zinc-700. #3F3F46
    static let zfZinc700 = Color(red: 63/255, green: 63/255, blue: 70/255)

    /// Zinc-800. #27272A
    static let zfZinc800 = Color(red: 39/255, green: 39/255, blue: 42/255)

    /// Zinc-900. #18181B
    static let zfZinc900 = Color(red: 24/255, green: 24/255, blue: 27/255)

    /// Zinc-950. #09090B
    static let zfZinc950 = Color(red: 9/255, green: 9/255, blue: 11/255)

    // MARK: - Semantic Colors

    /// Background color. White in light mode, Zinc-950 in dark mode.
    static let zfBackground = Color(light: .white, dark: .zfZinc950)

    /// Surface color. Zinc-50 in light mode, Zinc-900 in dark mode.
    static let zfSurface = Color(light: .zfZinc50, dark: .zfZinc900)

    /// Primary text color. Zinc-900 in light mode, Zinc-50 in dark mode.
    static let zfOnBackground = Color(light: .zfZinc900, dark: .zfZinc50)

    /// Secondary text color. Zinc-700 in light mode, Zinc-300 in dark mode.
    static let zfOnSurface = Color(light: .zfZinc700, dark: .zfZinc300)

    /// Border color. Zinc-200 in light mode, Zinc-800 in dark mode.
    static let zfBorder = Color(light: .zfZinc200, dark: .zfZinc800)
}

// MARK: - Light/Dark Mode Helper

extension Color {
    /// Create a color that adapts to light/dark mode.
    init(light: Color, dark: Color) {
        self.init(uiColor: UIColor { traitCollection in
            switch traitCollection.userInterfaceStyle {
            case .dark:
                return UIColor(dark)
            default:
                return UIColor(light)
            }
        })
    }
}

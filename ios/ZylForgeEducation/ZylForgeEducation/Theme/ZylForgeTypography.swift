import SwiftUI

// MARK: - ZylForge Typography

/// Typography system with Dynamic Type support.
struct ZylForgeTypography {

    // MARK: - Text Styles

    /// Large title style. Used for screen titles.
    struct LargeTitle: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.largeTitle, design: .rounded, weight: .bold))
                .foregroundColor(.zfOnBackground)
        }
    }

    /// Title style. Used for section headers.
    struct Title: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.title2, design: .rounded, weight: .semibold))
                .foregroundColor(.zfOnBackground)
        }
    }

    /// Headline style. Used for card titles.
    struct Headline: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.headline, weight: .semibold))
                .foregroundColor(.zfOnBackground)
        }
    }

    /// Body style. Used for paragraph text.
    struct Body: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.body))
                .foregroundColor(.zfOnBackground)
        }
    }

    /// Callout style. Used for secondary text.
    struct Callout: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.callout))
                .foregroundColor(.zfOnSurface)
        }
    }

    /// Caption style. Used for labels and metadata.
    struct Caption: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.caption))
                .foregroundColor(.zfOnSurface)
        }
    }

    /// Caption2 style. Used for small labels.
    struct Caption2: ViewModifier {
        func body(content: Content) -> some View {
            content
                .font(.system(.caption2))
                .foregroundColor(.zfZinc400)
        }
    }
}

// MARK: - View Extensions

extension View {
    /// Apply large title typography.
    func zfLargeTitle() -> some View {
        modifier(ZylForgeTypography.LargeTitle())
    }

    /// Apply title typography.
    func zfTitle() -> some View {
        modifier(ZylForgeTypography.Title())
    }

    /// Apply headline typography.
    func zfHeadline() -> some View {
        modifier(ZylForgeTypography.Headline())
    }

    /// Apply body typography.
    func zfBody() -> some View {
        modifier(ZylForgeTypography.Body())
    }

    /// Apply callout typography.
    func zfCallout() -> some View {
        modifier(ZylForgeTypography.Callout())
    }

    /// Apply caption typography.
    func zfCaption() -> some View {
        modifier(ZylForgeTypography.Caption())
    }

    /// Apply caption2 typography.
    func zfCaption2() -> some View {
        modifier(ZylForgeTypography.Caption2())
    }
}

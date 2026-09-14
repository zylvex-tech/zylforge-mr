package com.zylvex.zylforgetutorial.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import com.zylvex.zylforgetutorial.data.PreferencesRepository

/**
 * Extended colour tokens beyond Material3's built-in slots.
 * Accessed via `LocalZfColors.current.cardGradientStart` etc.
 */
@Immutable
data class ZfExtendedColors(
    val cardGradientStart: Color,
    val cardGradientEnd: Color,
    val glassSurface: Color,
    val accent: Color,
    val success: Color = Color(0xFF22C55E),
    val warning: Color = Color(0xFFF59E0B),
    val error: Color = Color(0xFFEF4444),
)

val LocalZfColors = staticCompositionLocalOf {
    ZfExtendedColors(
        cardGradientStart = ZfZinc900,
        cardGradientEnd = ZfZinc800,
        glassSurface = ZfGlassDark,
        accent = ZfTeal,
    )
}

// ── Default ZylForge (Zinc + Teal) ─────────────────────────────────────

private val DefaultDark = darkColorScheme(
    primary = ZfTeal,
    onPrimary = ZfZinc950,
    primaryContainer = ZfTealDark,
    onPrimaryContainer = ZfZinc50,
    secondary = ZfZinc400,
    onSecondary = ZfZinc950,
    secondaryContainer = ZfZinc700,
    onSecondaryContainer = ZfZinc200,
    tertiary = ZfTealLight,
    onTertiary = ZfZinc950,
    background = ZfZinc950,
    onBackground = ZfZinc200,
    surface = ZfZinc900,
    onSurface = ZfZinc200,
    surfaceVariant = ZfZinc800,
    onSurfaceVariant = ZfZinc400,
    outline = ZfZinc700,
    outlineVariant = ZfZinc800,
)

private val DefaultLight = lightColorScheme(
    primary = ZfTealDark,
    onPrimary = ZfZinc50,
    primaryContainer = ZfTeal,
    onPrimaryContainer = ZfZinc950,
    secondary = ZfZinc700,
    onSecondary = ZfZinc50,
    secondaryContainer = ZfZinc200,
    onSecondaryContainer = ZfZinc950,
    tertiary = ZfTeal,
    onTertiary = ZfZinc50,
    background = ZfZinc50,
    onBackground = ZfZinc900,
    surface = ZfZinc50,
    onSurface = ZfZinc900,
    surfaceVariant = ZfZinc200,
    onSurfaceVariant = ZfZinc700,
    outline = ZfZinc400,
    outlineVariant = ZfZinc200,
)

private val DefaultExtendedDark = ZfExtendedColors(
    cardGradientStart = ZfZinc900,
    cardGradientEnd = ZfZinc800,
    glassSurface = ZfGlassDark,
    accent = ZfTeal,
)

private val DefaultExtendedLight = ZfExtendedColors(
    cardGradientStart = ZfZinc200,
    cardGradientEnd = ZfZinc50,
    glassSurface = ZfGlassLight,
    accent = ZfTealDark,
)

// ── Midnight (Indigo/Violet) ──────────────────────────────────────────

private val MidnightDark = darkColorScheme(
    primary = MidnightPalette.primary,
    onPrimary = MidnightPalette.onPrimary,
    primaryContainer = MidnightPalette.primaryDark,
    onPrimaryContainer = Color(0xFFE0E7FF),
    secondary = Color(0xFF94A3B8),
    onSecondary = Color(0xFF0F172A),
    secondaryContainer = Color(0xFF334155),
    onSecondaryContainer = Color(0xFFE2E8F0),
    tertiary = MidnightPalette.primaryLight,
    onTertiary = Color(0xFF0F172A),
    background = MidnightPalette.background,
    onBackground = MidnightPalette.onBackground,
    surface = MidnightPalette.surface,
    onSurface = MidnightPalette.onSurface,
    surfaceVariant = MidnightPalette.surfaceVariant,
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = MidnightPalette.outline,
    outlineVariant = Color(0xFF1E293B),
)

private val MidnightLight = lightColorScheme(
    primary = MidnightPalette.primaryDark,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = MidnightPalette.primaryLight,
    onPrimaryContainer = Color(0xFF1E1B4B),
    secondary = Color(0xFF475569),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFE2E8F0),
    onSecondaryContainer = Color(0xFF0F172A),
    tertiary = MidnightPalette.primary,
    onTertiary = Color(0xFFFFFFFF),
    background = Color(0xFFF8FAFC),
    onBackground = Color(0xFF0F172A),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFE2E8F0),
    onSurfaceVariant = Color(0xFF475569),
    outline = Color(0xFF94A3B8),
    outlineVariant = Color(0xFFCBD5E1),
)

private val MidnightExtendedDark = ZfExtendedColors(
    cardGradientStart = MidnightPalette.cardGradientStart,
    cardGradientEnd = MidnightPalette.cardGradientEnd,
    glassSurface = Color(0xCC1A1A2E),
    accent = MidnightPalette.accent,
)

private val MidnightExtendedLight = ZfExtendedColors(
    cardGradientStart = Color(0xFFE0E7FF),
    cardGradientEnd = Color(0xFFC7D2FE),
    glassSurface = Color(0x4DE2E8F0),
    accent = MidnightPalette.primary,
)

// ── Ocean (Navy/Cyan) ─────────────────────────────────────────────────

private val OceanDark = darkColorScheme(
    primary = OceanPalette.primary,
    onPrimary = OceanPalette.onPrimary,
    primaryContainer = OceanPalette.primaryDark,
    onPrimaryContainer = Color(0xFFE0F7FA),
    secondary = Color(0xFF78909C),
    onSecondary = Color(0xFF0C1222),
    secondaryContainer = Color(0xFF263238),
    onSecondaryContainer = Color(0xFFE2E8F0),
    tertiary = OceanPalette.primaryLight,
    onTertiary = Color(0xFF0C1222),
    background = OceanPalette.background,
    onBackground = OceanPalette.onBackground,
    surface = OceanPalette.surface,
    onSurface = OceanPalette.onSurface,
    surfaceVariant = OceanPalette.surfaceVariant,
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = OceanPalette.outline,
    outlineVariant = Color(0xFF1E293B),
)

private val OceanLight = lightColorScheme(
    primary = OceanPalette.primaryDark,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = OceanPalette.primaryLight,
    onPrimaryContainer = Color(0xFF0C4A6E),
    secondary = Color(0xFF546E7A),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFE0E7EC),
    onSecondaryContainer = Color(0xFF0C1222),
    tertiary = OceanPalette.primary,
    onTertiary = Color(0xFFFFFFFF),
    background = Color(0xFFF0F9FF),
    onBackground = Color(0xFF0C1222),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0C1222),
    surfaceVariant = Color(0xFFE0E7EC),
    onSurfaceVariant = Color(0xFF546E7A),
    outline = Color(0xFF90A4AE),
    outlineVariant = Color(0xFFCFD8DC),
)

private val OceanExtendedDark = ZfExtendedColors(
    cardGradientStart = OceanPalette.cardGradientStart,
    cardGradientEnd = OceanPalette.cardGradientEnd,
    glassSurface = Color(0xCC162032),
    accent = OceanPalette.accent,
)

private val OceanExtendedLight = ZfExtendedColors(
    cardGradientStart = Color(0xFFE0F7FA),
    cardGradientEnd = Color(0xFFB2EBF2),
    glassSurface = Color(0x4DE0E7EC),
    accent = OceanPalette.primary,
)

// ── Forest (Emerald/Green) ────────────────────────────────────────────

private val ForestDark = darkColorScheme(
    primary = ForestPalette.primary,
    onPrimary = ForestPalette.onPrimary,
    primaryContainer = ForestPalette.primaryDark,
    onPrimaryContainer = Color(0xFFD1FAE5),
    secondary = Color(0xFF8D6E63),
    onSecondary = Color(0xFF0A1A14),
    secondaryContainer = Color(0xFF3E2723),
    onSecondaryContainer = Color(0xFFE2E8F0),
    tertiary = ForestPalette.primaryLight,
    onTertiary = Color(0xFF0A1A14),
    background = ForestPalette.background,
    onBackground = ForestPalette.onBackground,
    surface = ForestPalette.surface,
    onSurface = ForestPalette.onSurface,
    surfaceVariant = ForestPalette.surfaceVariant,
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = ForestPalette.outline,
    outlineVariant = Color(0xFF1C3A2E),
)

private val ForestLight = lightColorScheme(
    primary = ForestPalette.primaryDark,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = ForestPalette.primaryLight,
    onPrimaryContainer = Color(0xFF064E3B),
    secondary = Color(0xFF5D4037),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFEFEBE9),
    onSecondaryContainer = Color(0xFF0A1A14),
    tertiary = ForestPalette.accent,
    onTertiary = Color(0xFFFFFFFF),
    background = Color(0xFFF0FDF4),
    onBackground = Color(0xFF0A1A14),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0A1A14),
    surfaceVariant = Color(0xFFE8E0D8),
    onSurfaceVariant = Color(0xFF5D4037),
    outline = Color(0xFF8D6E63),
    outlineVariant = Color(0xFFD7CCC8),
)

private val ForestExtendedDark = ZfExtendedColors(
    cardGradientStart = ForestPalette.cardGradientStart,
    cardGradientEnd = ForestPalette.cardGradientEnd,
    glassSurface = Color(0xCC142920),
    accent = ForestPalette.accent,
)

private val ForestExtendedLight = ZfExtendedColors(
    cardGradientStart = Color(0xFFD1FAE5),
    cardGradientEnd = Color(0xFFA7F3D0),
    glassSurface = Color(0x4DE8E0D8),
    accent = ForestPalette.primaryDark,
)

// ── Sunset (Amber/Warm) ───────────────────────────────────────────────

private val SunsetDark = darkColorScheme(
    primary = SunsetPalette.primary,
    onPrimary = SunsetPalette.onPrimary,
    primaryContainer = SunsetPalette.primaryDark,
    onPrimaryContainer = Color(0xFFFFF8E1),
    secondary = Color(0xFFBCAAA4),
    onSecondary = Color(0xFF1C1114),
    secondaryContainer = Color(0xFF4E342E),
    onSecondaryContainer = Color(0xFFE2E8F0),
    tertiary = SunsetPalette.primaryLight,
    onTertiary = Color(0xFF1C1114),
    background = SunsetPalette.background,
    onBackground = SunsetPalette.onBackground,
    surface = SunsetPalette.surface,
    onSurface = SunsetPalette.onSurface,
    surfaceVariant = SunsetPalette.surfaceVariant,
    onSurfaceVariant = Color(0xFF94A3B8),
    outline = SunsetPalette.outline,
    outlineVariant = Color(0xFF3D242C),
)

private val SunsetLight = lightColorScheme(
    primary = SunsetPalette.primaryDark,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = SunsetPalette.primaryLight,
    onPrimaryContainer = Color(0xFF78350F),
    secondary = Color(0xFF795548),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFEFEBE9),
    onSecondaryContainer = Color(0xFF1C1114),
    tertiary = SunsetPalette.accent,
    onTertiary = Color(0xFFFFFFFF),
    background = Color(0xFFFFFBEB),
    onBackground = Color(0xFF1C1114),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1C1114),
    surfaceVariant = Color(0xFFF5E6D3),
    onSurfaceVariant = Color(0xFF795548),
    outline = Color(0xFFBCAAA4),
    outlineVariant = Color(0xFFD7CCC8),
)

private val SunsetExtendedDark = ZfExtendedColors(
    cardGradientStart = SunsetPalette.cardGradientStart,
    cardGradientEnd = SunsetPalette.cardGradientEnd,
    glassSurface = Color(0xCC2A1A1F),
    accent = SunsetPalette.accent,
)

private val SunsetExtendedLight = ZfExtendedColors(
    cardGradientStart = Color(0xFFFFF8E1),
    cardGradientEnd = Color(0xFFFFECB3),
    glassSurface = Color(0x4DF5E6D3),
    accent = SunsetPalette.primaryDark,
)

// ── Rose (Pink/Rose) ────────────────────────────────────────────────

private val RoseDark = darkColorScheme(
    primary = RosePalette.primary,
    onPrimary = RosePalette.onPrimary,
    primaryContainer = RosePalette.primaryDark,
    onPrimaryContainer = Color(0xFFFCE7F3),
    secondary = Color(0xFFD4A0C0),
    onSecondary = Color(0xFF1A0F17),
    secondaryContainer = Color(0xFF3D2235),
    onSecondaryContainer = Color(0xFFFCE7F3),
    tertiary = RosePalette.primaryLight,
    onTertiary = Color(0xFF1A0F17),
    background = RosePalette.background,
    onBackground = RosePalette.onBackground,
    surface = RosePalette.surface,
    onSurface = RosePalette.onSurface,
    surfaceVariant = RosePalette.surfaceVariant,
    onSurfaceVariant = Color(0xFFD4A0C0),
    outline = RosePalette.outline,
    outlineVariant = Color(0xFF3D2235),
)

private val RoseLight = lightColorScheme(
    primary = RosePalette.primaryDark,
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = RosePalette.primaryLight,
    onPrimaryContainer = Color(0xFF831843),
    secondary = Color(0xFF9D6B8A),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFFCE7F3),
    onSecondaryContainer = Color(0xFF1A0F17),
    tertiary = RosePalette.primary,
    onTertiary = Color(0xFFFFFFFF),
    background = Color(0xFFFDF2F8),
    onBackground = Color(0xFF1A0F17),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1A0F17),
    surfaceVariant = Color(0xFFFCE7F3),
    onSurfaceVariant = Color(0xFF6B5B6B),
    outline = Color(0xFFD4A0C0),
    outlineVariant = Color(0xFFE8D0E0),
)

private val RoseExtendedDark = ZfExtendedColors(
    cardGradientStart = RosePalette.cardGradientStart,
    cardGradientEnd = RosePalette.cardGradientEnd,
    glassSurface = Color(0xCC2A1725),
    accent = RosePalette.accent,
)

private val RoseExtendedLight = ZfExtendedColors(
    cardGradientStart = Color(0xFFFCE7F3),
    cardGradientEnd = Color(0xFFFBCFE8),
    glassSurface = Color(0x4DFCE7F3),
    accent = RosePalette.primaryDark,
)

// ── Theme Composable ──────────────────────────────────────────────────

/**
 * Resolves the active colour scheme from the user's [PreferencesRepository.ThemeMode]
 * and [PreferencesRepository.ThemePalette].
 */
@Composable
fun ZylForgeTheme(
    themeMode: PreferencesRepository.ThemeMode = PreferencesRepository.ThemeMode.System,
    themePalette: PreferencesRepository.ThemePalette = PreferencesRepository.ThemePalette.Default,
    content: @Composable () -> Unit,
) {
    val dark = when (themeMode) {
        PreferencesRepository.ThemeMode.System -> isSystemInDarkTheme()
        PreferencesRepository.ThemeMode.Light -> false
        PreferencesRepository.ThemeMode.Dark -> true
    }

    val (colorScheme, extendedColors) = when (themePalette) {
        PreferencesRepository.ThemePalette.Default -> if (dark) DefaultDark to DefaultExtendedDark else DefaultLight to DefaultExtendedLight
        PreferencesRepository.ThemePalette.Midnight -> if (dark) MidnightDark to MidnightExtendedDark else MidnightLight to MidnightExtendedLight
        PreferencesRepository.ThemePalette.Ocean -> if (dark) OceanDark to OceanExtendedDark else OceanLight to OceanExtendedLight
        PreferencesRepository.ThemePalette.Forest -> if (dark) ForestDark to ForestExtendedDark else ForestLight to ForestExtendedLight
        PreferencesRepository.ThemePalette.Sunset -> if (dark) SunsetDark to SunsetExtendedDark else SunsetLight to SunsetExtendedLight
        PreferencesRepository.ThemePalette.Rose -> if (dark) RoseDark to RoseExtendedDark else RoseLight to RoseExtendedLight
    }

    CompositionLocalProvider(LocalZfColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            content = content,
        )
    }
}

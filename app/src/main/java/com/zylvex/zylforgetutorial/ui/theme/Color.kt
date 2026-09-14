package com.zylvex.zylforgetutorial.ui.theme

import androidx.compose.ui.graphics.Color

// ── ZylForge Brand Teal (shared accent across all themes) ──────────────
val ZfTeal = Color(0xFF00D4C8)
val ZfTealDark = Color(0xFF00A89E)
val ZfTealLight = Color(0xFF4DFFE0)

// ── Zinc Grayscale (shared base) ───────────────────────────────────────
val ZfZinc950 = Color(0xFF09090B)
val ZfZinc900 = Color(0xFF18181B)
val ZfZinc800 = Color(0xFF27272A)
val ZfZinc700 = Color(0xFF3F3F46)
val ZfZinc600 = Color(0xFF52525B)
val ZfZinc500 = Color(0xFF71717A)
val ZfZinc400 = Color(0xFFA1A1AA)
val ZfZinc300 = Color(0xFFD4D4D8)
val ZfZinc200 = Color(0xFFE4E4E7)
val ZfZinc100 = Color(0xFFF4F4F5)
val ZfZinc50 = Color(0xFFFAFAFA)

// ── Glass Surface Colours ─────────────────────────────────────────────
val ZfGlassDark = Color(0xCC18181B)
val ZfGlassMid = Color(0x9927272A)
val ZfGlassLight = Color(0x4DE4E4E7)

// ── Theme Palettes ────────────────────────────────────────────────────

/** Midnight: Deep indigo/violet with electric blue accent */
object MidnightPalette {
    val primary = Color(0xFF6366F1)       // Indigo-500
    val primaryDark = Color(0xFF4F46E5)   // Indigo-600
    val primaryLight = Color(0xFFA5B4FC)  // Indigo-300
    val accent = Color(0xFF818CF8)        // Indigo-400
    val background = Color(0xFF0F0F23)    // Deep midnight
    val surface = Color(0xFF1A1A2E)       // Midnight surface
    val surfaceVariant = Color(0xFF25253E) // Midnight elevated
    val onPrimary = Color(0xFFFFFFFF)
    val onBackground = Color(0xFFE2E8F0)  // Slate-200
    val onSurface = Color(0xFFCBD5E1)     // Slate-300
    val outline = Color(0xFF334155)       // Slate-700
    val cardGradientStart = Color(0xFF1E1B4B) // Indigo-950
    val cardGradientEnd = Color(0xFF312E81)   // Indigo-900
}

/** Ocean: Deep navy with vibrant teal/cyan accent */
object OceanPalette {
    val primary = Color(0xFF06B6D4)       // Cyan-500
    val primaryDark = Color(0xFF0891B2)   // Cyan-600
    val primaryLight = Color(0xFF67E8F9)  // Cyan-300
    val accent = Color(0xFF22D3EE)        // Cyan-400
    val background = Color(0xFF0C1222)    // Deep ocean
    val surface = Color(0xFF162032)       // Ocean surface
    val surfaceVariant = Color(0xFF1E293B) // Ocean elevated
    val onPrimary = Color(0xFF0C1222)
    val onBackground = Color(0xFFE2E8F0)
    val onSurface = Color(0xFFCBD5E1)
    val outline = Color(0xFF334155)
    val cardGradientStart = Color(0xFF0C4A6E) // Sky-900
    val cardGradientEnd = Color(0xFF155E75)   // Cyan-800
}

/** Forest: Deep emerald/green with warm gold accent */
object ForestPalette {
    val primary = Color(0xFF10B981)       // Emerald-500
    val primaryDark = Color(0xFF059669)   // Emerald-600
    val primaryLight = Color(0xFF6EE7B7)  // Emerald-300
    val accent = Color(0xFFF59E0B)        // Amber-500 (gold)
    val background = Color(0xFF0A1A14)    // Deep forest
    val surface = Color(0xFF142920)       // Forest surface
    val surfaceVariant = Color(0xFF1C3A2E) // Forest elevated
    val onPrimary = Color(0xFFFFFFFF)
    val onBackground = Color(0xFFE2E8F0)
    val onSurface = Color(0xFFCBD5E1)
    val outline = Color(0xFF334155)
    val cardGradientStart = Color(0xFF064E3B) // Emerald-900
    val cardGradientEnd = Color(0xFF065F46)   // Emerald-800
}

/** Sunset: Deep warm burgundy with amber/orange accent */
object SunsetPalette {
    val primary = Color(0xFFF59E0B)       // Amber-500
    val primaryDark = Color(0xFFD97706)   // Amber-600
    val primaryLight = Color(0xFFFCD34D)  // Amber-300
    val accent = Color(0xFFEF4444)        // Red-500 (sunset glow)
    val background = Color(0xFF1C1114)    // Deep sunset
    val surface = Color(0xFF2A1A1F)       // Sunset surface
    val surfaceVariant = Color(0xFF3D242C) // Sunset elevated
    val onPrimary = Color(0xFF1C1114)
    val onBackground = Color(0xFFE2E8F0)
    val onSurface = Color(0xFFCBD5E1)
    val outline = Color(0xFF57534E)       // Stone-600
    val cardGradientStart = Color(0xFF78350F) // Amber-900
    val cardGradientEnd = Color(0xFF92400E)   // Amber-800
}

/** Rose: Deep mauve/rose with pink accent */
object RosePalette {
    val primary = Color(0xFFEC4899)       // Pink-500
    val primaryDark = Color(0xFFDB2777)   // Pink-600
    val primaryLight = Color(0xFFF9A8D4)  // Pink-300
    val accent = Color(0xFFF472B6)        // Pink-400
    val background = Color(0xFF1A0F17)    // Deep rose
    val surface = Color(0xFF2A1725)       // Rose surface
    val surfaceVariant = Color(0xFF3D2235) // Rose elevated
    val onPrimary = Color(0xFFFFFFFF)
    val onBackground = Color(0xFFFCE7F3)  // Pink-100
    val onSurface = Color(0xFFFBCFE8)     // Pink-200
    val outline = Color(0xFF6B5B6B)       // Muted mauve
    val cardGradientStart = Color(0xFF831843) // Rose-900
    val cardGradientEnd = Color(0xFF9D174D)   // Rose-800
}

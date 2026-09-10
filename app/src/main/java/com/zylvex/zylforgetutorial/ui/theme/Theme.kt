package com.zylvex.zylforgetutorial.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import com.zylvex.zylforgetutorial.data.PreferencesRepository

private val ZylForgeDarkScheme = darkColorScheme(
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

private val ZylForgeLightScheme = lightColorScheme(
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

/**
 * Resolves the active colour scheme from the user's [PreferencesRepository.ThemeMode].
 * - System: follows the OS dark/light setting.
 * - Light / Dark: forced.
 */
@Composable
fun ZylForgeTheme(
    themeMode: PreferencesRepository.ThemeMode = PreferencesRepository.ThemeMode.System,
    content: @Composable () -> Unit,
) {
    val dark = when (themeMode) {
        PreferencesRepository.ThemeMode.System -> isSystemInDarkTheme()
        PreferencesRepository.ThemeMode.Light -> false
        PreferencesRepository.ThemeMode.Dark -> true
    }
    MaterialTheme(
        colorScheme = if (dark) ZylForgeDarkScheme else ZylForgeLightScheme,
        content = content,
    )
}

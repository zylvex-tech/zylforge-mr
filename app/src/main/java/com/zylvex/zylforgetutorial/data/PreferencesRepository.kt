package com.zylvex.zylforgetutorial.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

/**
 * Persistent app preferences backed by DataStore.
 *
 * Holds:
 *  - theme mode (0 = system, 1 = light, 2 = dark)
 *  - egress policy: whether the app is permitted to emit data to external
 *    networks. The "sovereign / no egress" claim is enforced by [com.zylvex.zylforgetutorial.security.EgressGuard].
 *  - onboarding progress: the highest tutorial step the user has reached, so the
 *    tutorial resumes instead of restarting on every launch.
 *  - whether the institution demo has been opened at least once.
 */
class PreferencesRepository(private val context: Context) {

    private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "zylforge_prefs")

    enum class ThemeMode(val value: Int) {
        System(0), Light(1), Dark(2);

        companion object {
            fun from(value: Int) = entries.firstOrNull { it.value == value } ?: System
        }
    }

    /** Available colour palettes for the app UI. */
    enum class ThemePalette(val value: Int, val label: String) {
        Default(0, "ZylForge"),
        Midnight(1, "Midnight"),
        Ocean(2, "Ocean"),
        Forest(3, "Forest"),
        Sunset(4, "Sunset"),
        Rose(5, "Rose");

        companion object {
            fun from(value: Int) = entries.firstOrNull { it.value == value } ?: Default
        }
    }

    private object Keys {
        val THEME_MODE = intPreferencesKey("theme_mode")
        val THEME_PALETTE = intPreferencesKey("theme_palette")
        val EGRESS_ENABLED = booleanPreferencesKey("egress_enabled")
        val TUTORIAL_PROGRESS = intPreferencesKey("tutorial_progress")
        val INSTITUTION_DEMO_OPENED = booleanPreferencesKey("institution_demo_opened")
        val INSTALL_SALT = stringPreferencesKey("install_salt")
    }

    /**
     * Returns a unique per-install salt, generating and persisting one on first call.
     * Used to bind HMAC signatures to this specific installation.
     */
    suspend fun getOrCreateInstallSalt(): String {
        val existing = context.dataStore.data.first()[Keys.INSTALL_SALT]
        if (existing != null) return existing
        val salt = java.util.UUID.randomUUID().toString()
        context.dataStore.edit { it[Keys.INSTALL_SALT] = salt }
        return salt
    }

    val themeMode: Flow<ThemeMode> = context.dataStore.data
        .map { prefs -> ThemeMode.from(prefs[Keys.THEME_MODE] ?: ThemeMode.System.value) }

    val themePalette: Flow<ThemePalette> = context.dataStore.data
        .map { prefs -> ThemePalette.from(prefs[Keys.THEME_PALETTE] ?: ThemePalette.Default.value) }

    val egressEnabled: Flow<Boolean> = context.dataStore.data
        .map { prefs -> prefs[Keys.EGRESS_ENABLED] ?: false }

    val tutorialProgress: Flow<Int> = context.dataStore.data
        .map { prefs -> prefs[Keys.TUTORIAL_PROGRESS] ?: 0 }

    val institutionDemoOpened: Flow<Boolean> = context.dataStore.data
        .map { prefs -> prefs[Keys.INSTITUTION_DEMO_OPENED] ?: false }

    suspend fun setThemeMode(mode: ThemeMode) {
        context.dataStore.edit { it[Keys.THEME_MODE] = mode.value }
    }

    suspend fun setThemePalette(palette: ThemePalette) {
        context.dataStore.edit { it[Keys.THEME_PALETTE] = palette.value }
    }

    suspend fun setEgressEnabled(enabled: Boolean) {
        context.dataStore.edit { it[Keys.EGRESS_ENABLED] = enabled }
    }

    suspend fun setTutorialProgress(step: Int) {
        val current = runCatching { context.dataStore.data.first()[Keys.TUTORIAL_PROGRESS] ?: 0 }.getOrDefault(0)
        if (step > current) {
            context.dataStore.edit { it[Keys.TUTORIAL_PROGRESS] = step }
        }
    }

    suspend fun setInstitutionDemoOpened() {
        context.dataStore.edit { it[Keys.INSTITUTION_DEMO_OPENED] = true }
    }

    suspend fun resetOnboarding() {
        context.dataStore.edit { it[Keys.TUTORIAL_PROGRESS] = 0 }
    }
}

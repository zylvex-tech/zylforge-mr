package com.zylvex.zylforgetutorial.data

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * Exposes DataStore-backed preferences to the Compose UI and provides
 * suspending setters. A single instance is provided from the Application class
 * via [com.zylvex.zylforgetutorial.ZylForgeApplication].
 */
class PreferencesViewModel(application: Application) : AndroidViewModel(application) {

    private val repo = PreferencesRepository(application)

    val themeMode: StateFlow<PreferencesRepository.ThemeMode> =
        repo.themeMode.stateIn(viewModelScope, SharingStarted.Eagerly, PreferencesRepository.ThemeMode.System)

    val themePalette: StateFlow<PreferencesRepository.ThemePalette> =
        repo.themePalette.stateIn(viewModelScope, SharingStarted.Eagerly, PreferencesRepository.ThemePalette.Default)

    val egressEnabled: StateFlow<Boolean> =
        repo.egressEnabled.stateIn(viewModelScope, SharingStarted.Eagerly, false)

    val tutorialProgress: StateFlow<Int> =
        repo.tutorialProgress.stateIn(viewModelScope, SharingStarted.Eagerly, 0)

    val institutionDemoOpened: StateFlow<Boolean> =
        repo.institutionDemoOpened.stateIn(viewModelScope, SharingStarted.Eagerly, false)

    fun setThemeMode(mode: PreferencesRepository.ThemeMode) = viewModelScope.launch {
        repo.setThemeMode(mode)
    }

    fun setThemePalette(palette: PreferencesRepository.ThemePalette) = viewModelScope.launch {
        repo.setThemePalette(palette)
    }

    fun setEgressEnabled(enabled: Boolean) = viewModelScope.launch {
        repo.setEgressEnabled(enabled)
    }

    fun recordTutorialStep(step: Int) = viewModelScope.launch {
        repo.setTutorialProgress(step)
    }

    fun markInstitutionDemoOpened() = viewModelScope.launch {
        repo.setInstitutionDemoOpened()
    }

    fun resetOnboarding() = viewModelScope.launch {
        repo.resetOnboarding()
    }

    /**
     * Returns a unique per-install salt, generating one on first call.
     * Used to bind HMAC signatures to this specific installation.
     */
    suspend fun getOrCreateInstallSalt(): String = repo.getOrCreateInstallSalt()
}

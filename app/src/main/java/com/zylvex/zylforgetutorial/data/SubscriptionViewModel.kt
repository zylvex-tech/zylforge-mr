package com.zylvex.zylforgetutorial.data

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * Subscription tier model for ZylForge Education.
 *
 * In production, this would integrate with Google Play Billing Library.
 * Currently provides the complete domain model with local state management.
 */
class SubscriptionViewModel(application: Application) : AndroidViewModel(application) {

    /** Available subscription tiers. */
    enum class Tier(val id: String, val label: String, val monthlyPrice: String, val yearlyPrice: String) {
        FREE("free", "Free", "$0", "$0"),
        PRO("pro", "Pro", "$9.99/mo", "$79.99/yr"),
        ENTERPRISE("enterprise", "Enterprise", "$29.99/mo", "$249.99/yr"),
    }

    /** Feature gating per tier. */
    data class TierFeatures(
        val maxLearningPaths: Int,
        val maxLessonsPerPath: Int,
        val aiTutorMessagesPerDay: Int,
        val exportFormats: List<String>,
        val offlineAccess: Boolean,
        val prioritySupport: Boolean,
        val institutionGovernance: Boolean,
        val customBranding: Boolean,
    )

    private val _currentTier = MutableStateFlow(Tier.FREE)
    val currentTier: StateFlow<Tier> = _currentTier

    private val _isDemoMode = MutableStateFlow(true)
    val isDemoMode: StateFlow<Boolean> = _isDemoMode

    private val _aiMessagesUsedToday = MutableStateFlow(0)
    val aiMessagesUsedToday: StateFlow<Int> = _aiMessagesUsedToday

    fun getFeatures(tier: Tier): TierFeatures = when (tier) {
        Tier.FREE -> TierFeatures(
            maxLearningPaths = 1,
            maxLessonsPerPath = 8,
            aiTutorMessagesPerDay = 10,
            exportFormats = listOf("STL"),
            offlineAccess = true,
            prioritySupport = false,
            institutionGovernance = false,
            customBranding = false,
        )
        Tier.PRO -> TierFeatures(
            maxLearningPaths = Int.MAX_VALUE,
            maxLessonsPerPath = Int.MAX_VALUE,
            aiTutorMessagesPerDay = 200,
            exportFormats = listOf("STL", "STEP", "OBJ", "3MF"),
            offlineAccess = true,
            prioritySupport = true,
            institutionGovernance = false,
            customBranding = false,
        )
        Tier.ENTERPRISE -> TierFeatures(
            maxLearningPaths = Int.MAX_VALUE,
            maxLessonsPerPath = Int.MAX_VALUE,
            aiTutorMessagesPerDay = Int.MAX_VALUE,
            exportFormats = listOf("STL", "STEP", "OBJ", "3MF", "IGES", "JT"),
            offlineAccess = true,
            prioritySupport = true,
            institutionGovernance = true,
            customBranding = true,
        )
    }

    fun canUseAiTutor(): Boolean {
        val features = getFeatures(_currentTier.value)
        return _aiMessagesUsedToday.value <= features.aiTutorMessagesPerDay
    }

    fun recordAiMessage() {
        _aiMessagesUsedToday.value++
    }

    fun setDemoMode(enabled: Boolean) {
        _isDemoMode.value = enabled
    }

    fun upgradeTo(tier: Tier) {
        // In production: launch Google Play Billing flow
        // For now: direct state update for demo/testing
        _currentTier.value = tier
        _isDemoMode.value = false
    }

    fun resetToFree() {
        _currentTier.value = Tier.FREE
        _aiMessagesUsedToday.value = 0
    }
}

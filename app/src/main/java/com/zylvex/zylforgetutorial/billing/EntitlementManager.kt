package com.zylvex.zylforgetutorial.billing

import android.util.Log
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map

/**
 * Centralized entitlement logic.
 *
 * Derives the user's current tier from active purchases.
 * For the demo, tier is derived from in-memory purchases (reset on restart).
 * For production, this would verify purchase signatures server-side.
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   - Production builds must verify purchase tokens server-side
 *   - Enterprise tier is handled outside consumer billing (organizational entitlement)
 *   - Entitlement refresh should happen on app launch and periodically
 */
class EntitlementManager(private val billingService: BillingService) {

    companion object {
        private const val TAG = "EntitlementManager"
    }

    /** Product ID to tier mapping. */
    private val productTierMap = mapOf(
        "zylforge_pro_monthly" to SubscriptionTier.PRO,
        "zylforge_pro_yearly" to SubscriptionTier.PRO,
        "zylforge_enterprise_monthly" to SubscriptionTier.ENTERPRISE,
        "zylforge_enterprise_yearly" to SubscriptionTier.ENTERPRISE,
    )

    /** Derive the current tier from active purchases. */
    fun deriveTier(purchases: List<PurchaseRecord>): SubscriptionTier {
        if (purchases.isEmpty()) return SubscriptionTier.FREE

        // Check for enterprise first (higher priority)
        val hasEnterprise = purchases.any {
            productTierMap[it.productId] == SubscriptionTier.ENTERPRISE && !it.isExpired
        }
        if (hasEnterprise) return SubscriptionTier.ENTERPRISE

        // Check for pro
        val hasPro = purchases.any {
            productTierMap[it.productId] == SubscriptionTier.PRO && !it.isExpired
        }
        if (hasPro) return SubscriptionTier.PRO

        return SubscriptionTier.FREE
    }

    /** Reactive tier derived from purchase stream. */
    val currentTier: Flow<SubscriptionTier> = billingService.purchases.map { deriveTier(it) }

    /** Feature gating per tier. */
    fun getFeatures(tier: SubscriptionTier): TierFeatures = when (tier) {
        SubscriptionTier.FREE -> TierFeatures(
            maxLearningPaths = 1,
            maxLessonsPerPath = 8,
            aiTutorMessagesPerDay = 10,
            exportFormats = listOf("STL"),
            offlineAccess = true,
            prioritySupport = false,
            institutionGovernance = false,
            customBranding = false,
        )
        SubscriptionTier.PRO -> TierFeatures(
            maxLearningPaths = Int.MAX_VALUE,
            maxLessonsPerPath = Int.MAX_VALUE,
            aiTutorMessagesPerDay = 200,
            exportFormats = listOf("STL", "STEP", "OBJ", "3MF"),
            offlineAccess = true,
            prioritySupport = true,
            institutionGovernance = false,
            customBranding = false,
        )
        SubscriptionTier.ENTERPRISE -> TierFeatures(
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

    fun canUseAiTutor(tier: SubscriptionTier, messagesUsed: Int): Boolean {
        val features = getFeatures(tier)
        return messagesUsed <= features.aiTutorMessagesPerDay
    }
}

/** Tier for entitlement derivation. Mirrors SubscriptionViewModel.Tier. */
enum class SubscriptionTier { FREE, PRO, ENTERPRISE }

/** Feature gating per tier. Mirrors SubscriptionViewModel.TierFeatures. */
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

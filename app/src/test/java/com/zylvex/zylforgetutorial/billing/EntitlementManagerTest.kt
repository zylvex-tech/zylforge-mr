package com.zylvex.zylforgetutorial.billing

import org.junit.Assert.*
import org.junit.Before
import org.junit.Test

/**
 * Unit tests for [EntitlementManager].
 *
 * Verifies tier derivation, feature gating, and AI tutor quota.
 */
class EntitlementManagerTest {

    private lateinit var entitlementManager: EntitlementManager

    @Before
    fun setUp() {
        entitlementManager = EntitlementManager(DemoBillingService())
    }

    @Test
    fun `deriveTier returns FREE when no purchases`() {
        assertEquals(SubscriptionTier.FREE, entitlementManager.deriveTier(emptyList()))
    }

    @Test
    fun `deriveTier returns PRO for pro purchase`() {
        val purchases = listOf(
            PurchaseRecord("token", "zylforge_pro_monthly", System.currentTimeMillis(), true, false),
        )
        assertEquals(SubscriptionTier.PRO, entitlementManager.deriveTier(purchases))
    }

    @Test
    fun `deriveTier returns ENTERPRISE for enterprise purchase`() {
        val purchases = listOf(
            PurchaseRecord("token", "zylforge_enterprise_monthly", System.currentTimeMillis(), true, false),
        )
        assertEquals(SubscriptionTier.ENTERPRISE, entitlementManager.deriveTier(purchases))
    }

    @Test
    fun `deriveTier prefers ENTERPRISE over PRO`() {
        val purchases = listOf(
            PurchaseRecord("token1", "zylforge_pro_monthly", System.currentTimeMillis(), true, false),
            PurchaseRecord("token2", "zylforge_enterprise_monthly", System.currentTimeMillis(), true, false),
        )
        assertEquals(SubscriptionTier.ENTERPRISE, entitlementManager.deriveTier(purchases))
    }

    @Test
    fun `deriveTier returns FREE for expired purchases`() {
        val purchases = listOf(
            PurchaseRecord("token", "zylforge_pro_monthly", System.currentTimeMillis(), true, true),
        )
        assertEquals(SubscriptionTier.FREE, entitlementManager.deriveTier(purchases))
    }

    @Test
    fun `deriveTier returns FREE for unknown product`() {
        val purchases = listOf(
            PurchaseRecord("token", "unknown_product", System.currentTimeMillis(), true, false),
        )
        assertEquals(SubscriptionTier.FREE, entitlementManager.deriveTier(purchases))
    }

    @Test
    fun `getFeatures for FREE tier`() {
        val features = entitlementManager.getFeatures(SubscriptionTier.FREE)
        assertEquals(1, features.maxLearningPaths)
        assertEquals(8, features.maxLessonsPerPath)
        assertEquals(10, features.aiTutorMessagesPerDay)
        assertEquals(listOf("STL"), features.exportFormats)
        assertFalse(features.institutionGovernance)
    }

    @Test
    fun `getFeatures for PRO tier`() {
        val features = entitlementManager.getFeatures(SubscriptionTier.PRO)
        assertEquals(Int.MAX_VALUE, features.maxLearningPaths)
        assertEquals(200, features.aiTutorMessagesPerDay)
        assertTrue(features.exportFormats.contains("STEP"))
        assertFalse(features.institutionGovernance)
    }

    @Test
    fun `getFeatures for ENTERPRISE tier`() {
        val features = entitlementManager.getFeatures(SubscriptionTier.ENTERPRISE)
        assertEquals(Int.MAX_VALUE, features.maxLearningPaths)
        assertEquals(Int.MAX_VALUE, features.aiTutorMessagesPerDay)
        assertTrue(features.institutionGovernance)
        assertTrue(features.customBranding)
    }

    @Test
    fun `canUseAiTutor respects quota`() {
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.FREE, 0))
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.FREE, 9))
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.FREE, 10))
        assertFalse(entitlementManager.canUseAiTutor(SubscriptionTier.FREE, 11))
        assertFalse(entitlementManager.canUseAiTutor(SubscriptionTier.FREE, 100))
    }

    @Test
    fun `canUseAiTutor PRO has high quota`() {
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.PRO, 199))
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.PRO, 200))
        assertFalse(entitlementManager.canUseAiTutor(SubscriptionTier.PRO, 201))
    }

    @Test
    fun `canUseAiTutor ENTERPRISE has unlimited quota`() {
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.ENTERPRISE, 0))
        assertTrue(entitlementManager.canUseAiTutor(SubscriptionTier.ENTERPRISE, Int.MAX_VALUE))
    }
}

package com.zylvex.zylforgetutorial.billing

import android.app.Activity
import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Demo billing service.
 *
 * Provides in-memory tier switching with NO real purchases, NO Play Console
 * integration, and NO persistent entitlement. Tier resets on app restart.
 *
 * Marked as demo: the app MUST display [com.zylvex.zylforgetutorial.ui.components.DemoModeBanner]
 * whenever this service is active.
 */
class DemoBillingService : BillingService {

    companion object {
        private const val TAG = "DemoBillingService"
    }

    private val _connectionState = MutableStateFlow<BillingService.ConnectionState>(
        BillingService.ConnectionState.Connected,
    )
    override val connectionState: StateFlow<BillingService.ConnectionState> =
        _connectionState.asStateFlow()

    private val _purchases = MutableStateFlow<List<PurchaseRecord>>(emptyList())
    override val purchases: StateFlow<List<PurchaseRecord>> = _purchases.asStateFlow()

    private val demoProducts = listOf(
        Product(
            productId = "zylforge_pro_monthly",
            type = ProductType.SUBSCRIPTION,
            title = "ZylForge Pro",
            description = "Unlimited learning paths, 200 AI messages/day",
            monthlyPrice = "$9.99/mo",
            yearlyPrice = "$79.99/yr",
        ),
        Product(
            productId = "zylforge_pro_yearly",
            type = ProductType.SUBSCRIPTION,
            title = "ZylForge Pro (Annual)",
            description = "Unlimited learning paths, 200 AI messages/day",
            monthlyPrice = "$9.99/mo",
            yearlyPrice = "$79.99/yr",
        ),
    )

    override fun connect() {
        SafeLog.d(TAG, "connect (demo) — always connected")
        _connectionState.value = BillingService.ConnectionState.Connected
    }

    override fun disconnect() {
        SafeLog.d(TAG, "disconnect (demo)")
        _connectionState.value = BillingService.ConnectionState.Disconnected
    }

    override suspend fun queryProducts(): List<Product> {
        SafeLog.d(TAG, "queryProducts (demo) — returning mock products")
        return demoProducts
    }

    override suspend fun launchPurchaseFlow(activity: Activity, productId: String): PurchaseResult {
        SafeLog.d(TAG, "launchPurchaseFlow (demo) — simulating success for $productId")
        val record = PurchaseRecord(
            purchaseToken = "demo_token_$productId",
            productId = productId,
            purchaseTime = System.currentTimeMillis(),
            isAcknowledged = true,
            isExpired = false,
        )
        _purchases.value = listOf(record)
        return PurchaseResult.Success
    }

    override suspend fun acknowledgePurchase(purchaseToken: String) {
        SafeLog.d(TAG, "acknowledgePurchase (demo) — no-op: $purchaseToken")
    }

    override suspend fun queryPurchases(): List<PurchaseRecord> {
        SafeLog.d(TAG, "queryPurchases (demo) — returning current purchases")
        return _purchases.value
    }
}

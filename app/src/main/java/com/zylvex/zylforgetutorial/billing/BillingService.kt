package com.zylvex.zylforgetutorial.billing

import android.app.Activity
import kotlinx.coroutines.flow.Flow

/**
 * Abstraction for Google Play Billing integration.
 *
 * Platform-specific implementations (Play Billing, demo, etc.)
 * implement this interface. The rest of the app references only this interface.
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   - Add com.android.billingclient:billing dependency
 *   - Configure products in Google Play Console
 *   - Swap DemoBillingService for PlayBillingService in Koin module
 */
interface BillingService {

    /** Establish a connection to the billing backend. */
    fun connect()

    /** Disconnect from the billing backend. */
    fun disconnect()

    /** Query available products. */
    suspend fun queryProducts(): List<Product>

    /** Launch the native purchase flow. Returns the updated purchases on success. */
    suspend fun launchPurchaseFlow(activity: Activity, productId: String): PurchaseResult

    /** Acknowledge a successful purchase. */
    suspend fun acknowledgePurchase(purchaseToken: String)

    /** Query current active purchases. */
    suspend fun queryPurchases(): List<PurchaseRecord>

    /** Reactive connection state. */
    val connectionState: Flow<ConnectionState>

    /** Reactive stream of active purchases. */
    val purchases: Flow<List<PurchaseRecord>>

    sealed class ConnectionState {
        object Disconnected : ConnectionState()
        object Connecting : ConnectionState()
        object Connected : ConnectionState()
        data class Error(val code: Int, val message: String) : ConnectionState()
    }
}

/** A product available for purchase. */
data class Product(
    val productId: String,
    val type: ProductType,
    val title: String,
    val description: String,
    val monthlyPrice: String,
    val yearlyPrice: String,
)

enum class ProductType { SUBSCRIPTION, IN_APP }

/** A verified purchase record. */
data class PurchaseRecord(
    val purchaseToken: String,
    val productId: String,
    val purchaseTime: Long,
    val isAcknowledged: Boolean,
    val isExpired: Boolean,
)

/** Result of a purchase flow. */
sealed class PurchaseResult {
    object Success : PurchaseResult()
    object UserCancelled : PurchaseResult()
    object AlreadyOwned : PurchaseResult()
    data class Error(val code: Int, val message: String) : PurchaseResult()
}

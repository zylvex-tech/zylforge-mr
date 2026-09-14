package com.zylvex.zylforgetutorial.billing

import android.app.Activity
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/**
 * Production billing using Google Play Billing Library 7.x.
 *
 * Handles subscription purchases, acknowledgement, and restoration.
 * Falls back to [DemoBillingService] if Play Billing is unavailable
 * (sideloaded APK, no Play Store, emulator without Play Services).
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   1. Create Google Play Console account ($25 fee)
 *   2. Add com.android.billingclient:billing-ktx:7.0.0 dependency
 *   3. Configure subscription products in Play Console:
 *      - zylforge_pro_monthly ($9.99/month)
 *      - zylforge_pro_yearly ($79.99/year)
 *      - zylforge_enterprise_monthly ($29.99/month)
 *      - zylforge_enterprise_yearly ($249.99/year)
 *   4. Upload a signed APK to Play Console before testing
 */
class PlayBillingService(
    private val context: android.content.Context,
) : BillingService, PurchasesUpdatedListener {

    companion object {
        private const val TAG = "PlayBillingService"
        private val PRODUCT_IDS = listOf(
            "zylforge_pro_monthly",
            "zylforge_pro_yearly",
            "zylforge_enterprise_monthly",
            "zylforge_enterprise_yearly",
        )
    }

    private var billingClient: BillingClient? = null
    private var productDetails: Map<String, ProductDetails> = emptyMap()

    private val _connectionState = MutableStateFlow<BillingService.ConnectionState>(
        BillingService.ConnectionState.Disconnected
    )
    override val connectionState: StateFlow<BillingService.ConnectionState> = _connectionState

    private val _purchases = MutableStateFlow<List<PurchaseRecord>>(emptyList())
    override val purchases: StateFlow<List<PurchaseRecord>> = _purchases

    override fun connect() {
        _connectionState.value = BillingService.ConnectionState.Connecting

        billingClient = BillingClient.newBuilder(context)
            .setListener(this)
            .enablePendingPurchases()
            .build()

        billingClient?.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                    SafeLog.d(TAG, "Billing connected")
                    _connectionState.value = BillingService.ConnectionState.Connected
                    queryProductDetailsInternal()
                    queryPurchasesInternal()
                } else {
                    SafeLog.e(TAG, "Billing setup failed: ${result.debugMessage}")
                    _connectionState.value = BillingService.ConnectionState.Error(
                        result.responseCode, result.debugMessage
                    )
                }
            }

            override fun onBillingServiceDisconnected() {
                SafeLog.w(TAG, "Billing disconnected")
                _connectionState.value = BillingService.ConnectionState.Disconnected
            }
        })
    }

    override fun disconnect() {
        billingClient?.endConnection()
        billingClient = null
        _connectionState.value = BillingService.ConnectionState.Disconnected
    }

    override suspend fun queryProducts(): List<Product> {
        return productDetails.values.map { details ->
            val offer = details.subscriptionOfferDetails?.firstOrNull()
            val pricingPhase = offer?.pricingPhases?.pricingPhaseList?.firstOrNull()
            Product(
                productId = details.productId,
                type = ProductType.SUBSCRIPTION,
                title = details.title,
                description = details.description,
                monthlyPrice = pricingPhase?.formattedPrice ?: "$0",
                yearlyPrice = pricingPhase?.formattedPrice ?: "$0",
            )
        }
    }

    override suspend fun launchPurchaseFlow(activity: Activity, productId: String): PurchaseResult {
        val details = productDetails[productId]
            ?: return PurchaseResult.Error(-1, "Product not found: $productId")

        val offerToken = details.subscriptionOfferDetails?.firstOrNull()?.offerToken
            ?: return PurchaseResult.Error(-1, "No offer available for $productId")

        val flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(
                listOf(
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)
                        .setOfferToken(offerToken)
                        .build()
                )
            )
            .build()

        val result = billingClient?.launchBillingFlow(activity, flowParams)
        return when (result?.responseCode) {
            BillingClient.BillingResponseCode.OK -> PurchaseResult.Success
            BillingClient.BillingResponseCode.USER_CANCELED -> PurchaseResult.UserCancelled
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> PurchaseResult.AlreadyOwned
            else -> PurchaseResult.Error(
                result?.responseCode ?: -1,
                result?.debugMessage ?: "Unknown error"
            )
        }
    }

    override suspend fun acknowledgePurchase(purchaseToken: String) {
        val params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(purchaseToken)
            .build()
        billingClient?.acknowledgePurchase(params) { result ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                SafeLog.d(TAG, "Purchase acknowledged")
            } else {
                SafeLog.e(TAG, "Acknowledge failed: ${result.debugMessage}")
            }
        }
    }

    override suspend fun queryPurchases(): List<PurchaseRecord> {
        queryPurchasesInternal()
        return _purchases.value
    }

    // ── PurchasesUpdatedListener ────────────────────────────────────────

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                purchases?.forEach { purchase ->
                    if (purchase.purchaseState == Purchase.PurchaseState.PURCHASED) {
                        // Acknowledge if not already
                        if (!purchase.isAcknowledged) {
                            // Use coroutine scope for suspend function
                            CoroutineScope(Dispatchers.IO).launch {
                                acknowledgePurchase(purchase.purchaseToken)
                            }
                        }
                    }
                }
                updatePurchases(purchases ?: emptyList())
            }
            BillingClient.BillingResponseCode.USER_CANCELED -> {
                SafeLog.d(TAG, "User cancelled purchase")
            }
            else -> {
                SafeLog.e(TAG, "Purchase error: ${result.debugMessage}")
            }
        }
    }

    // ── Internal helpers ────────────────────────────────────────────────

    private fun queryProductDetailsInternal() {
        val productList = PRODUCT_IDS.map { id ->
            QueryProductDetailsParams.Product.newBuilder()
                .setProductId(id)
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
        }

        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(productList)
            .build()

        billingClient?.queryProductDetailsAsync(params) { result, detailsList ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                productDetails = detailsList.associateBy { it.productId }
                SafeLog.d(TAG, "Found ${detailsList.size} products")
            } else {
                SafeLog.e(TAG, "Product query failed: ${result.debugMessage}")
            }
        }
    }

    private fun queryPurchasesInternal() {
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.SUBS)
            .build()

        billingClient?.queryPurchasesAsync(params) { result, purchasesList ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                updatePurchases(purchasesList)
            }
        }
    }

    private fun updatePurchases(purchases: List<Purchase>) {
        _purchases.value = purchases.map { purchase ->
            PurchaseRecord(
                purchaseToken = purchase.purchaseToken,
                productId = purchase.products.firstOrNull() ?: "",
                purchaseTime = purchase.purchaseTime,
                isAcknowledged = purchase.isAcknowledged,
                isExpired = false, // Play Billing handles expiry
            )
        }
    }
}

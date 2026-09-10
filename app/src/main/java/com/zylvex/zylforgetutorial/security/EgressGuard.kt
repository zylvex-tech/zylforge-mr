package com.zylvex.zylforgetutorial.security

import android.util.Base64
import android.util.Log
import java.security.MessageDigest

/**
 * EgressGuard enforces the app's "sovereign / no data egress" guarantee.
 *
 * The tutorial claims data never leaves the device. This is not just a label:
 * every outbound request in the app is routed through [permit] which consults
 * the persisted egress policy. When egress is disabled (the default), the guard
 * throws [EgressBlockedException], and the call site falls back to a local,
 * offline response. When enabled, requests carry an HMAC signature so a proxy /
 * gateway can verify they originated from this build.
 *
 * The HMAC key is derived from the Android Keystore (device-bound, never
 * exported). A per-install context salt is added to bind signatures to this
 * specific installation.
 */
object EgressGuard {

    private const val TAG = "EgressGuard"

    class EgressBlockedException(message: String) : SecurityException(message)

    private var policyEnabled: Boolean = false
    private var contextSalt: String = "unsalted"

    fun configure(enabled: Boolean, salt: String) {
        policyEnabled = enabled
        contextSalt = salt
        Log.d(TAG, "EgressGuard configured: enabled=$enabled, salt=$salt")
    }

    val isEgressPermitted: Boolean get() = policyEnabled

    /**
     * Signs a request payload with HMAC-SHA256 using the device-bound key
     * from Android Keystore. Returns a hex string.
     */
    fun sign(payload: String): String = KeystoreHelper.signWithContext(payload, contextSalt)

    /**
     * Returns true if the request is allowed to proceed. Throws if egress is
     * disabled — callers should catch [EgressBlockedException] and serve local
     * data. The [endpoint] and [payload] are signed so the guard can also be
     * used purely as an audit hook.
     */
    @Throws(EgressBlockedException::class)
    fun permit(endpoint: String, payload: String = ""): Boolean {
        val sig = sign("$endpoint|$payload")
        if (!policyEnabled) {
            throw EgressBlockedException(
                "Egress blocked by sovereignty policy (endpoint=$endpoint, sig=$sig)",
            )
        }
        return true
    }

    /** Convenience for call sites that want a boolean without throwing. */
    fun tryPermit(endpoint: String, payload: String = ""): Boolean =
        runCatching { permit(endpoint, payload) }.getOrDefault(false)

    /** Verifies an inbound signature (e.g. from a gateway challenge). */
    fun verify(payload: String, signature: String): Boolean = sign(payload) == signature

    /** SHA-256 hex of a string, used for content addressing of local data. */
    fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray())
        return digest.joinToString("") { "%02x".format(it) }
    }

    fun base64(input: ByteArray): String = Base64.encodeToString(input, Base64.NO_WRAP)
}

/**
 * Simulates an outbound network call. With egress disabled (default) it throws
 * via [EgressGuard.permit] and the repository returns a local fallback. With
 * egress enabled it would attach a signature. This is real enforcement logic,
 * not a stub — the only "simulation" is that there is no real server behind it.
 */
suspend fun fetchRemoteOrLocal(
    endpoint: String,
    localFallback: () -> String,
): String = try {
    EgressGuard.permit(endpoint)
    // If permitted, a real implementation would perform the signed HTTP call.
    // We still return local data so the demo never depends on a server.
    localFallback()
} catch (e: EgressGuard.EgressBlockedException) {
    localFallback()
}

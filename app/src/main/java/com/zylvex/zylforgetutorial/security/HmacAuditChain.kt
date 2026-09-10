package com.zylvex.zylforgetutorial.security

import android.util.Log
import javax.crypto.spec.SecretKeySpec

/**
 * HmacAuditChain implements the institution governance audit trail.
 *
 * Each audit entry is chained: entry[N].hash = HMAC-SHA256(key, entry[N-1].hash
 * || entry[N].payload). The chaining means any tampering with a historical entry
 * breaks verification of every subsequent entry — exactly the integrity property
 * claimed by the production platform's "HMAC-keyed audit chain".
 *
 * The chain key is derived from the device-bound Android Keystore key plus a
 * per-install context salt. This ensures audit signatures are both device-bound
 * and installation-specific.
 *
 * Verification walks the chain and returns a [AuditReport] with the index of the
 * first broken link (or null if the whole chain is intact).
 */
object HmacAuditChain {

    private const val TAG = "HmacAuditChain"

    data class Entry(
        val id: Int,
        val actor: String,
        val action: String,
        val timestamp: Long,
        val payload: String,
        val prevHash: String,
        val hash: String,
    )

    data class AuditReport(
        val intact: Boolean,
        val brokenAtIndex: Int?, // null when intact
        val verifiedCount: Int,
        val headHash: String,
    )

    private fun hmac(data: String, salt: String): String =
        KeystoreHelper.signWithContext(data, "audit:$salt")

    fun computeHash(prevHash: String, payload: String, salt: String): String =
        hmac("$prevHash|$payload", salt)

    /**
     * Appends an entry to an existing chain. [prevHash] must be the head hash of
     * the current chain (or the GENESIS constant for the first entry).
     */
    fun append(chain: List<Entry>, actor: String, action: String, payload: String, salt: String): Entry {
        val prevHash = chain.lastOrNull()?.hash ?: GENESIS
        val fullPayload = "$actor|$action|$payload|${System.currentTimeMillis()}"
        val hash = computeHash(prevHash, fullPayload, salt)
        Log.d(TAG, "Appended audit entry ${chain.size + 1}: $action by $actor")
        return Entry(
            id = (chain.lastOrNull()?.id ?: 0) + 1,
            actor = actor,
            action = action,
            timestamp = System.currentTimeMillis(),
            payload = fullPayload,
            prevHash = prevHash,
            hash = hash,
        )
    }

    fun verify(chain: List<Entry>, salt: String): AuditReport {
        if (chain.isEmpty()) {
            return AuditReport(intact = true, brokenAtIndex = null, verifiedCount = 0, headHash = GENESIS)
        }
        for (i in chain.indices) {
            val e = chain[i]
            val expectedPrev = chain.getOrNull(i - 1)?.hash ?: GENESIS
            if (e.prevHash != expectedPrev) {
                Log.w(TAG, "Chain broken at entry $i: prevHash mismatch")
                return AuditReport(intact = false, brokenAtIndex = i, verifiedCount = i, headHash = chain.last().hash)
            }
            val expectedHash = hmac("${e.prevHash}|${e.payload}", salt)
            if (e.hash != expectedHash) {
                Log.w(TAG, "Chain broken at entry $i: hash mismatch")
                return AuditReport(intact = false, brokenAtIndex = i, verifiedCount = i, headHash = chain.last().hash)
            }
        }
        return AuditReport(intact = true, brokenAtIndex = null, verifiedCount = chain.size, headHash = chain.last().hash)
    }

    const val GENESIS = "GENESIS"
}

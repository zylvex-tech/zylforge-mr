package com.zylvex.zylforgetutorial.security

import java.security.MessageDigest
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * HmacAuditChain implements the institution governance audit trail.
 *
 * Each audit entry is chained: entry[N].hash = HMAC-SHA256(key, entry[N-1].hash
 * || entry[N].payload). The chaining means any tampering with a historical entry
 * breaks verification of every subsequent entry — exactly the integrity property
 * claimed by the production platform's "HMAC-keyed audit chain".
 *
 * The chain key is derived from the sovereignty secret + a per-install salt. In a
 * production deployment this would live in the OS credential vault; here it is
 * derived locally so the demo is fully offline and self-contained.
 *
 * Verification walks the chain and returns a [AuditReport] with the index of the
 * first broken link (or null if the whole chain is intact).
 */
object HmacAuditChain {

    private const val SECRET = "zylforge-audit-demo-v1"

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

    private fun key(salt: String) = SecretKeySpec((SECRET + ":" + salt).toByteArray(), "HmacSHA256")

    private fun hmac(key: SecretKeySpec, data: String): String {
        val mac = Mac.getInstance("HmacSHA256").apply { init(key) }
        return mac.doFinal(data.toByteArray()).joinToString("") { "%02x".format(it) }
    }

    fun computeHash(prevHash: String, payload: String, salt: String): String {
        val key = key(salt)
        return hmac(key, "$prevHash|$payload")
    }

    /**
     * Appends an entry to an existing chain. [prevHash] must be the head hash of
     * the current chain (or the GENESIS constant for the first entry).
     */
    fun append(chain: List<Entry>, actor: String, action: String, payload: String, salt: String): Entry {
        val prevHash = chain.lastOrNull()?.hash ?: GENESIS
        val fullPayload = "$actor|$action|$payload|${System.currentTimeMillis()}"
        val hash = computeHash(prevHash, fullPayload, salt)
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
        val keySpec = key(salt)
        for (i in chain.indices) {
            val e = chain[i]
            val expectedPrev = chain.getOrNull(i - 1)?.hash ?: GENESIS
            if (e.prevHash != expectedPrev) {
                return AuditReport(intact = false, brokenAtIndex = i, verifiedCount = i, headHash = chain.last().hash)
            }
            val expectedHash = hmac(keySpec, "${e.prevHash}|${e.payload}")
            if (e.hash != expectedHash) {
                return AuditReport(intact = false, brokenAtIndex = i, verifiedCount = i, headHash = chain.last().hash)
            }
        }
        return AuditReport(intact = true, brokenAtIndex = null, verifiedCount = chain.size, headHash = chain.last().hash)
    }

    const val GENESIS = "GENESIS"
}

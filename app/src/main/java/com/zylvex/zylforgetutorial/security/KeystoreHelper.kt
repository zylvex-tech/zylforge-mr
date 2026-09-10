package com.zylvex.zylforgetutorial.security

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Log
import java.security.KeyStore
import javax.crypto.KeyGenerator
import javax.crypto.Mac
import javax.crypto.SecretKey
import javax.crypto.spec.SecretKeySpec

/**
 * Manages HMAC keys backed by the Android Keystore.
 *
 * On first use, generates a random 256-bit key and stores it under [KEY_ALIAS].
 * Subsequent calls retrieve the existing key. This ensures the HMAC secret is
 * device-bound and never hard-coded in source.
 */
object KeystoreHelper {

    private const val TAG = "KeystoreHelper"
    private const val ANDROID_KEYSTORE = "AndroidKeyStore"
    private const val KEY_ALIAS = "zylforge_hmac_key"
    private const val HMAC_ALGORITHM = "HmacSHA256"

    /**
     * Returns the device-bound HMAC key. Generates one on first call.
     * The key never leaves the Keystore hardware (where supported).
     */
    fun getOrCreateKey(): SecretKey {
        val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }

        // Return existing key if present
        keyStore.getEntry(KEY_ALIAS, null)?.let { entry ->
            return (entry as KeyStore.SecretKeyEntry).secretKey
        }

        // Generate new key
        return generateKey()
    }

    /**
     * Signs [payload] with the device-bound key and returns a hex-encoded HMAC.
     */
    fun sign(payload: String): String {
        val key = getOrCreateKey()
        val mac = Mac.getInstance(HMAC_ALGORITHM).apply { init(key) }
        val digest = mac.doFinal(payload.toByteArray())
        return digest.joinToString("") { "%02x".format(it) }
    }

    /**
     * Signs [payload] using a composite key derived from the device key and
     * an application-specific [contextSalt]. This binds signatures to both
     * the device and the calling context (e.g. "egress" vs "audit").
     */
    fun signWithContext(payload: String, contextSalt: String): String {
        val deviceKey = getOrCreateKey()
        val composite = SecretKeySpec(
            (deviceKey.encoded.toList() + contextSalt.toByteArray().toList()).toByteArray(),
            HMAC_ALGORITHM,
        )
        val mac = Mac.getInstance(HMAC_ALGORITHM).apply { init(composite) }
        val digest = mac.doFinal(payload.toByteArray())
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun generateKey(): SecretKey {
        val keyGen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256, ANDROID_KEYSTORE)
        val spec = KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY,
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build()
        keyGen.init(spec)
        val key = keyGen.generateKey()
        Log.i(TAG, "Generated new HMAC key in Android Keystore")
        return key
    }
}

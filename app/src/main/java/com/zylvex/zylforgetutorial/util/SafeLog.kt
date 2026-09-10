package com.zylvex.zylforgetutorial.util

/**
 * Unit-test-safe logging wrapper.
 *
 * Delegates to [android.util.Log] on device, falls back to stdout in JVM tests.
 */
object SafeLog {
    fun d(tag: String, message: String) {
        try {
            android.util.Log.d(tag, message)
        } catch (_: Throwable) {
            println("D/$tag: $message")
        }
    }

    fun w(tag: String, message: String, throwable: Throwable? = null) {
        try {
            if (throwable != null) {
                android.util.Log.w(tag, message, throwable)
            } else {
                android.util.Log.w(tag, message)
            }
        } catch (_: Throwable) {
            println("W/$tag: $message ${throwable?.message ?: ""}")
        }
    }

    fun e(tag: String, message: String, throwable: Throwable? = null) {
        try {
            if (throwable != null) {
                android.util.Log.e(tag, message, throwable)
            } else {
                android.util.Log.e(tag, message)
            }
        } catch (_: Throwable) {
            println("E/$tag: $message ${throwable?.message ?: ""}")
        }
    }
}

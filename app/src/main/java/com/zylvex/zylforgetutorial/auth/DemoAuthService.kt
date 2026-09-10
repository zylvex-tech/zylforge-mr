package com.zylvex.zylforgetutorial.auth

import android.util.Log
import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.UUID

/**
 * Demo authentication service.
 *
 * Performs local validation and returns synthetic users.
 * NEVER contacts a real identity provider. All state is ephemeral (resets on app restart).
 *
 * Marked as demo: the app MUST display [com.zylvex.zylforgetutorial.ui.components.DemoModeBanner]
 * whenever this service is active.
 */
class DemoAuthService : AuthService {

    companion object {
        private const val TAG = "DemoAuthService"
        private const val SIMULATED_DELAY_MS = 500L
    }

    private val _authState = MutableStateFlow<AuthState>(AuthState.Unauthenticated)
    override val authState: StateFlow<AuthState> = _authState.asStateFlow()

    private var currentUser: User? = null

    override suspend fun signInWithEmail(email: String, password: String): AuthResult {
        SafeLog.d(TAG, "signInWithEmail (demo): $email")
        delay(SIMULATED_DELAY_MS)

        if (!email.contains("@") || !email.contains(".")) {
            return AuthResult.Failure(AuthError.InvalidCredentials)
        }
        if (password.length < 6) {
            return AuthResult.Failure(AuthError.InvalidCredentials)
        }

        val user = User(
            uid = UUID.randomUUID().toString(),
            email = email,
            displayName = email.substringBefore("@"),
            isAnonymous = false,
            provider = AuthProvider.EMAIL,
        )
        currentUser = user
        _authState.value = AuthState.Authenticated(user)
        return AuthResult.Success
    }

    override suspend fun signUpWithEmail(
        email: String,
        password: String,
        displayName: String,
    ): AuthResult {
        SafeLog.d(TAG, "signUpWithEmail (demo): $email")
        delay(SIMULATED_DELAY_MS)

        if (!email.contains("@") || !email.contains(".")) {
            return AuthResult.Failure(AuthError.InvalidCredentials)
        }
        if (password.length < 6) {
            return AuthResult.Failure(AuthError.WeakPassword)
        }
        if (displayName.isBlank()) {
            return AuthResult.Failure(AuthError.InvalidCredentials)
        }

        val user = User(
            uid = UUID.randomUUID().toString(),
            email = email,
            displayName = displayName,
            isAnonymous = false,
            provider = AuthProvider.EMAIL,
        )
        currentUser = user
        _authState.value = AuthState.Authenticated(user)
        return AuthResult.Success
    }

    override suspend fun signInWithGoogle(idToken: String): AuthResult {
        SafeLog.d(TAG, "signInWithGoogle (demo) — not configured")
        delay(SIMULATED_DELAY_MS)
        return AuthResult.Failure(AuthError.Unknown("Google Sign-In is not configured. External commissioning required."))
    }

    override suspend fun signInWithGitHub(accessToken: String): AuthResult {
        SafeLog.d(TAG, "signInWithGitHub (demo) — not configured")
        delay(SIMULATED_DELAY_MS)
        return AuthResult.Failure(AuthError.Unknown("GitHub Sign-In is not configured. External commissioning required."))
    }

    override suspend fun signOut(): AuthResult {
        SafeLog.d(TAG, "signOut (demo)")
        currentUser = null
        _authState.value = AuthState.Unauthenticated
        return AuthResult.Success
    }

    override suspend fun deleteAccount(): AuthResult {
        SafeLog.d(TAG, "deleteAccount (demo)")
        currentUser = null
        _authState.value = AuthState.Unauthenticated
        return AuthResult.Success
    }

    override suspend fun resetPassword(email: String): AuthResult {
        SafeLog.d(TAG, "resetPassword (demo): $email")
        delay(SIMULATED_DELAY_MS)
        return AuthResult.Success
    }

    override fun getCurrentUser(): User? = currentUser

    override suspend fun refreshToken(): Boolean {
        SafeLog.d(TAG, "refreshToken (demo) — always succeeds")
        return currentUser != null
    }
}

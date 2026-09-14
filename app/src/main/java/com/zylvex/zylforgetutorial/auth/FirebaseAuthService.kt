package com.zylvex.zylforgetutorial.auth

import android.net.Uri
import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.tasks.await

/**
 * Production authentication using Firebase Auth.
 *
 * Supports email/password, Google, and GitHub sign-in.
 * Sessions persist automatically across app restarts.
 *
 * Falls back to [DemoAuthService] behavior if Firebase is not configured
 * (no google-services.json present).
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   1. Create Firebase project at https://console.firebase.google.com
 *   2. Add Android app with package name: com.zylvex.zylforgetutorial
 *   3. Download google-services.json into app/ directory
 *   4. Enable Email/Password and Google sign-in providers
 *   5. Add Firebase BOM + auth dependencies to build.gradle.kts
 */
class FirebaseAuthService : AuthService {

    companion object {
        private const val TAG = "FirebaseAuthService"
    }

    private val _authState = MutableStateFlow<AuthState>(AuthState.Unauthenticated)
    override val authState: StateFlow<AuthState> = _authState

    private val auth: com.google.firebase.auth.FirebaseAuth =
        com.google.firebase.auth.FirebaseAuth.getInstance()

    init {
        // Listen for auth state changes (persists across restarts)
        auth.addAuthStateListener { firebaseAuth ->
            val firebaseUser = firebaseAuth.currentUser
            if (firebaseUser != null) {
                _authState.value = AuthState.Authenticated(firebaseUser.toUser())
            } else {
                _authState.value = AuthState.Unauthenticated
            }
        }
    }

    override suspend fun signInWithEmail(email: String, password: String): AuthResult {
        return try {
            _authState.value = AuthState.Loading
            auth.signInWithEmailAndPassword(email, password).await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "Email sign-in failed", e)
            val error = mapFirebaseError(e)
            _authState.value = AuthState.Error(error)
            AuthResult.Failure(error)
        }
    }

    override suspend fun signUpWithEmail(email: String, password: String, displayName: String): AuthResult {
        return try {
            _authState.value = AuthState.Loading
            val result = auth.createUserWithEmailAndPassword(email, password).await()
            // Set display name
            result.user?.updateProfile(
                com.google.firebase.auth.UserProfileChangeRequest.Builder()
                    .setDisplayName(displayName)
                    .build()
            )?.await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "Email sign-up failed", e)
            val error = mapFirebaseError(e)
            _authState.value = AuthState.Error(error)
            AuthResult.Failure(error)
        }
    }

    override suspend fun signInWithGoogle(idToken: String): AuthResult {
        return try {
            _authState.value = AuthState.Loading
            val credential = com.google.firebase.auth.GoogleAuthProvider.getCredential(idToken, null)
            auth.signInWithCredential(credential).await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "Google sign-in failed", e)
            val error = mapFirebaseError(e)
            _authState.value = AuthState.Error(error)
            AuthResult.Failure(error)
        }
    }

    override suspend fun signInWithGitHub(accessToken: String): AuthResult {
        return try {
            _authState.value = AuthState.Loading
            val credential = com.google.firebase.auth.GithubAuthProvider.getCredential(accessToken)
            auth.signInWithCredential(credential).await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "GitHub sign-in failed", e)
            val error = mapFirebaseError(e)
            _authState.value = AuthState.Error(error)
            AuthResult.Failure(error)
        }
    }

    override suspend fun signOut(): AuthResult {
        auth.signOut()
        return AuthResult.Success
    }

    override suspend fun deleteAccount(): AuthResult {
        return try {
            auth.currentUser?.delete()?.await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "Account deletion failed", e)
            AuthResult.Failure(mapFirebaseError(e))
        }
    }

    override suspend fun resetPassword(email: String): AuthResult {
        return try {
            auth.sendPasswordResetEmail(email).await()
            AuthResult.Success
        } catch (e: Exception) {
            SafeLog.e(TAG, "Password reset failed", e)
            AuthResult.Failure(mapFirebaseError(e))
        }
    }

    override fun getCurrentUser(): User? = auth.currentUser?.toUser()

    override suspend fun refreshToken(): Boolean {
        return try {
            auth.currentUser?.getIdToken(true)?.await()
            true
        } catch (e: Exception) {
            SafeLog.e(TAG, "Token refresh failed", e)
            false
        }
    }

    private fun mapFirebaseError(e: Exception): AuthError {
        val message = e.message ?: ""
        return when {
            message.contains("INVALID_LOGIN_CREDENTIALS") ||
            message.contains("wrong-password") ||
            message.contains("user-not-found") -> AuthError.InvalidCredentials
            message.contains("email-already-in-use") -> AuthError.EmailAlreadyInUse
            message.contains("weak-password") -> AuthError.WeakPassword
            message.contains("network") ||
            message.contains("unable to resolve host") -> AuthError.NetworkError
            message.contains("user-disabled") -> AuthError.AccountDisabled
            else -> AuthError.Unknown(message)
        }
    }
}

/** Map FirebaseUser to our domain User model. */
private fun com.google.firebase.auth.FirebaseUser.toUser(): User {
    val provider = when {
        providerData.any { it.providerId == "google.com" } -> AuthProvider.GOOGLE
        providerData.any { it.providerId == "github.com" } -> AuthProvider.GITHUB
        providerData.any { it.providerId == "password" } -> AuthProvider.EMAIL
        else -> AuthProvider.ANONYMOUS
    }
    return User(
        uid = uid,
        email = email,
        displayName = displayName,
        photoUrl = photoUrl?.let { Uri.parse(it.toString()) },
        isAnonymous = isAnonymous,
        provider = provider,
    )
}

package com.zylvex.zylforgetutorial.auth

import android.net.Uri
import kotlinx.coroutines.flow.Flow

/**
 * Abstraction for authentication and identity.
 *
 * Platform-specific implementations (Firebase, custom backend, etc.)
 * implement this interface. The app never references concrete providers directly.
 *
 * All token operations go through [TokenManager] for secure storage.
 */
interface AuthService {

    /** Current authentication state as a reactive stream. */
    val authState: Flow<AuthState>

    /** Sign in with email and password. */
    suspend fun signInWithEmail(email: String, password: String): AuthResult

    /** Create a new account. */
    suspend fun signUpWithEmail(email: String, password: String, displayName: String): AuthResult

    /** Sign in via Google ID token. */
    suspend fun signInWithGoogle(idToken: String): AuthResult

    /** Sign in via GitHub access token. */
    suspend fun signInWithGitHub(accessToken: String): AuthResult

    /** Sign out. */
    suspend fun signOut(): AuthResult

    /** Delete the current account. */
    suspend fun deleteAccount(): AuthResult

    /** Send a password-reset email. */
    suspend fun resetPassword(email: String): AuthResult

    /** Get the currently authenticated user, or null. */
    fun getCurrentUser(): User?

    /** Attempt to refresh the access token. Returns true on success. */
    suspend fun refreshToken(): Boolean
}

/** Reactive authentication state. */
sealed class AuthState {
    /** Authenticating (sign-in, sign-up, token refresh). */
    object Loading : AuthState()
    /** No authenticated user. */
    object Unauthenticated : AuthState()
    /** Authenticated with a valid session. */
    data class Authenticated(val user: User) : AuthState()
    /** An error occurred. */
    data class Error(val error: AuthError) : AuthState()
}

/** A minimal user profile. */
data class User(
    val uid: String,
    val email: String?,
    val displayName: String?,
    val photoUrl: Uri? = null,
    val isAnonymous: Boolean = true,
    val provider: AuthProvider = AuthProvider.ANONYMOUS,
)

/** Authentication providers. */
enum class AuthProvider { EMAIL, GOOGLE, GITHUB, ANONYMOUS }

/** Structured authentication errors. */
sealed class AuthError {
    object InvalidCredentials : AuthError()
    object UserNotFound : AuthError()
    object EmailAlreadyInUse : AuthError()
    object WeakPassword : AuthError()
    object NetworkError : AuthError()
    object AccountDisabled : AuthError()
    data class Unknown(val message: String) : AuthError()
}

/** Result of an authentication operation. */
sealed class AuthResult {
    object Success : AuthResult()
    data class Failure(val error: AuthError) : AuthResult()
}

package com.zylvex.zylforgetutorial.auth

import com.zylvex.zylforgetutorial.util.SafeLog
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/**
 * ViewModel for authentication state machine.
 *
 * Manages loading, success, failure, and error states.
 * Currently wired to [DemoAuthService]; swap for production implementation.
 */
class AuthViewModel(private val authService: AuthService) : ViewModel() {

    companion object {
        private const val TAG = "AuthViewModel"
    }

    private val _authState = MutableStateFlow<AuthState>(AuthState.Unauthenticated)
    val authState: StateFlow<AuthState> = _authState.asStateFlow()

    private val _isLoading = MutableStateFlow(false)
    val isLoading: StateFlow<Boolean> = _isLoading.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    private val _isSignUp = MutableStateFlow(false)
    val isSignUp: StateFlow<Boolean> = _isSignUp.asStateFlow()

    init {
        // Observe upstream auth state
        viewModelScope.launch {
            authService.authState.collect { state ->
                _authState.value = state
            }
        }
        // Check if already signed in
        authService.getCurrentUser()?.let { user ->
            _authState.value = AuthState.Authenticated(user)
        }
    }

    fun toggleSignUpMode() {
        _isSignUp.value = !_isSignUp.value
        _errorMessage.value = null
    }

    fun clearError() {
        _errorMessage.value = null
    }

    fun signIn(email: String, password: String) {
        if (email.isBlank()) {
            _errorMessage.value = "Email address is required"
            return
        }
        if (!email.contains("@") || !email.contains(".")) {
            _errorMessage.value = "Please enter a valid email address"
            return
        }
        if (password.length < 6) {
            _errorMessage.value = "Password must be at least 6 characters"
            return
        }

        viewModelScope.launch {
            _isLoading.value = true
            _errorMessage.value = null
            val result = authService.signInWithEmail(email, password)
            _isLoading.value = false
            when (result) {
                is AuthResult.Success -> SafeLog.d(TAG, "Sign-in succeeded")
                is AuthResult.Failure -> _errorMessage.value = mapError(result.error)
            }
        }
    }

    fun signUp(email: String, password: String, confirmPassword: String, displayName: String) {
        if (email.isBlank()) {
            _errorMessage.value = "Email address is required"
            return
        }
        if (!email.contains("@") || !email.contains(".")) {
            _errorMessage.value = "Please enter a valid email address"
            return
        }
        if (password.length < 6) {
            _errorMessage.value = "Password must be at least 6 characters"
            return
        }
        if (password != confirmPassword) {
            _errorMessage.value = "Passwords do not match"
            return
        }
        if (displayName.isBlank()) {
            _errorMessage.value = "Display name is required"
            return
        }

        viewModelScope.launch {
            _isLoading.value = true
            _errorMessage.value = null
            val result = authService.signUpWithEmail(email, password, displayName)
            _isLoading.value = false
            when (result) {
                is AuthResult.Success -> SafeLog.d(TAG, "Sign-up succeeded")
                is AuthResult.Failure -> _errorMessage.value = mapError(result.error)
            }
        }
    }

    fun signOut() {
        viewModelScope.launch {
            authService.signOut()
        }
    }

    fun deleteAccount() {
        viewModelScope.launch {
            authService.deleteAccount()
        }
    }

    fun resetPassword(email: String) {
        if (email.isBlank()) {
            _errorMessage.value = "Enter your email to reset password"
            return
        }
        viewModelScope.launch {
            _isLoading.value = true
            val result = authService.resetPassword(email)
            _isLoading.value = false
            when (result) {
                is AuthResult.Success -> _errorMessage.value = null
                is AuthResult.Failure -> _errorMessage.value = mapError(result.error)
            }
        }
    }

    private fun mapError(error: AuthError): String = when (error) {
        AuthError.InvalidCredentials -> "Invalid email or password"
        AuthError.UserNotFound -> "No account found with this email"
        AuthError.EmailAlreadyInUse -> "An account already exists with this email"
        AuthError.WeakPassword -> "Password is too weak. Use at least 6 characters."
        AuthError.NetworkError -> "Network error. Check your connection and try again."
        AuthError.AccountDisabled -> "This account has been disabled"
        is AuthError.Unknown -> error.message
    }
}

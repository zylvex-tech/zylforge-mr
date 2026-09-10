package com.zylvex.zylforgetutorial.auth

import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test

/**
 * Unit tests for [DemoAuthService].
 *
 * Verifies local validation, sign-in, sign-up, sign-out, and error paths.
 * No Android Context required — pure JVM tests.
 */
class DemoAuthServiceTest {

    private lateinit var service: DemoAuthService

    @Before
    fun setUp() {
        service = DemoAuthService()
    }

    @Test
    fun `initial state is Unauthenticated`() = runTest {
        val state = service.authState.value
        assertTrue(state is AuthState.Unauthenticated)
    }

    @Test
    fun `signInWithEmail succeeds with valid credentials`() = runTest {
        val result = service.signInWithEmail("user@example.com", "password123")
        assertTrue(result is AuthResult.Success)
        val state = service.authState.value
        assertTrue(state is AuthState.Authenticated)
        val user = (state as AuthState.Authenticated).user
        assertEquals("user@example.com", user.email)
        assertEquals(AuthProvider.EMAIL, user.provider)
        assertFalse(user.isAnonymous)
    }

    @Test
    fun `signInWithEmail fails with invalid email`() = runTest {
        val result = service.signInWithEmail("not-an-email", "password123")
        assertTrue(result is AuthResult.Failure)
        assertEquals(AuthError.InvalidCredentials, (result as AuthResult.Failure).error)
    }

    @Test
    fun `signInWithEmail fails with short password`() = runTest {
        val result = service.signInWithEmail("user@example.com", "12345")
        assertTrue(result is AuthResult.Failure)
        assertEquals(AuthError.InvalidCredentials, (result as AuthResult.Failure).error)
    }

    @Test
    fun `signUpWithEmail succeeds with valid input`() = runTest {
        val result = service.signUpWithEmail("new@example.com", "password123", "New User")
        assertTrue(result is AuthResult.Success)
        val user = (service.authState.value as AuthState.Authenticated).user
        assertEquals("new@example.com", user.email)
        assertEquals("New User", user.displayName)
    }

    @Test
    fun `signUpWithEmail fails with blank displayName`() = runTest {
        val result = service.signUpWithEmail("new@example.com", "password123", "")
        assertTrue(result is AuthResult.Failure)
        assertEquals(AuthError.InvalidCredentials, (result as AuthResult.Failure).error)
    }

    @Test
    fun `signUpWithEmail fails with weak password`() = runTest {
        val result = service.signUpWithEmail("new@example.com", "12345", "User")
        assertTrue(result is AuthResult.Failure)
        assertEquals(AuthError.WeakPassword, (result as AuthResult.Failure).error)
    }

    @Test
    fun `signOut clears user and sets Unauthenticated`() = runTest {
        service.signInWithEmail("user@example.com", "password123")
        assertTrue(service.authState.value is AuthState.Authenticated)

        val result = service.signOut()
        assertTrue(result is AuthResult.Success)
        assertTrue(service.authState.value is AuthState.Unauthenticated)
        assertNull(service.getCurrentUser())
    }

    @Test
    fun `deleteAccount clears user`() = runTest {
        service.signInWithEmail("user@example.com", "password123")
        val result = service.deleteAccount()
        assertTrue(result is AuthResult.Success)
        assertNull(service.getCurrentUser())
    }

    @Test
    fun `getCurrentUser returns null when not authenticated`() {
        assertNull(service.getCurrentUser())
    }

    @Test
    fun `getCurrentUser returns user after sign-in`() = runTest {
        service.signInWithEmail("user@example.com", "password123")
        val user = service.getCurrentUser()
        assertNotNull(user)
        assertEquals("user@example.com", user?.email)
    }

    @Test
    fun `signInWithGoogle returns not configured error`() = runTest {
        val result = service.signInWithGoogle("fake-token")
        assertTrue(result is AuthResult.Failure)
        val error = (result as AuthResult.Failure).error
        assertTrue(error is AuthError.Unknown)
        assertTrue((error as AuthError.Unknown).message.contains("not configured"))
    }

    @Test
    fun `signInWithGitHub returns not configured error`() = runTest {
        val result = service.signInWithGitHub("fake-token")
        assertTrue(result is AuthResult.Failure)
    }

    @Test
    fun `resetPassword always succeeds`() = runTest {
        val result = service.resetPassword("user@example.com")
        assertTrue(result is AuthResult.Success)
    }

    @Test
    fun `refreshToken succeeds when authenticated`() = runTest {
        service.signInWithEmail("user@example.com", "password123")
        assertTrue(service.refreshToken())
    }

    @Test
    fun `refreshToken fails when not authenticated`() = runTest {
        assertFalse(service.refreshToken())
    }
}

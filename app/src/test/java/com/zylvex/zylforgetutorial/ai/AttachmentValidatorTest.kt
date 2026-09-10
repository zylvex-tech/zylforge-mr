package com.zylvex.zylforgetutorial.ai

import org.junit.Assert.*
import org.junit.Test

/**
 * Unit tests for [AttachmentValidator].
 */
class AttachmentValidatorTest {

    private fun fakeAttachment(
        name: String = "test.pdf",
        mimeType: String = "application/pdf",
        sizeBytes: Long = 1024,
    ) = Attachment(
        name = name,
        mimeType = mimeType,
        sizeBytes = sizeBytes,
    )

    @Test
    fun `valid PDF passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment())
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `valid PNG passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "image/png"))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `valid STL passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "model/stl"))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `valid STEP passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "application/step"))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `valid markdown passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "text/markdown"))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `file exceeding 10MB fails validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(sizeBytes = 11 * 1024 * 1024))
        assertTrue(result is ValidationResult.Invalid)
        assertTrue((result as ValidationResult.Invalid).reason.contains("exceeds"))
    }

    @Test
    fun `file at exactly 10MB passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(sizeBytes = 10L * 1024 * 1024))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `unauthorized MIME type fails validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "application/x-executable"))
        assertTrue(result is ValidationResult.Invalid)
        assertTrue((result as ValidationResult.Invalid).reason.contains("not supported"))
    }

    @Test
    fun `EXE mime type fails validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(mimeType = "application/x-msdownload"))
        assertTrue(result is ValidationResult.Invalid)
    }

    @Test
    fun `zero-size file passes validation`() {
        val result = AttachmentValidator.validate(fakeAttachment(sizeBytes = 0))
        assertTrue(result is ValidationResult.Valid)
    }

    @Test
    fun `allowed MIME types set is non-empty`() {
        assertTrue(AttachmentValidator.ALLOWED_MIME_TYPES.isNotEmpty())
    }

    @Test
    fun `max size is 10MB`() {
        assertEquals(10L * 1024 * 1024, AttachmentValidator.MAX_SIZE_BYTES)
    }
}

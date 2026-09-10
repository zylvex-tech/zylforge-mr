package com.zylvex.zylforgetutorial.ai

import android.net.Uri
import kotlinx.coroutines.flow.Flow

/**
 * Abstraction for AI tutor backend communication.
 *
 * Platform-specific implementations (demo, production API, etc.)
 * implement this interface. The UI references only this interface.
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   - Configure AI backend URL in BuildConfig or secure storage
 *   - Set up rate limiting and entitlement enforcement
 *   - Configure attachment handling and storage
 *   - Add timeout and retry policies
 */
interface AiTutorService {

    /** Send a message and get a complete response. */
    suspend fun sendMessage(message: String, attachments: List<Attachment>): AiResponse

    /** Stream a response chunk by chunk. */
    suspend fun streamMessage(message: String, attachments: List<Attachment>): Flow<AiChunk>

    /** Check if the service is available. */
    fun isAvailable(): Boolean

    /** Get remaining messages for the current period. */
    fun getRemainingQuota(): Int
}

/** A complete response from the AI. */
data class AiResponse(
    val content: String,
    val isSuccessful: Boolean,
    val error: AiError? = null,
)

/** A chunk of a streamed response. */
data class AiChunk(
    val text: String,
    val isFinal: Boolean,
)

/** An attachment to send with a message. */
data class Attachment(
    val name: String,
    val mimeType: String,
    val sizeBytes: Long,
    val uri: Uri? = null,
)

/** Structured AI service errors. */
sealed class AiError {
    object NetworkError : AiError()
    object QuotaExceeded : AiError()
    object ServiceUnavailable : AiError()
    object Timeout : AiError()
    data class InvalidRequest(val reason: String) : AiError()
    data class Unknown(val message: String) : AiError()
}

/** Attachment validation result. */
sealed class ValidationResult {
    object Valid : ValidationResult()
    data class Invalid(val reason: String) : ValidationResult()
}

/**
 * Validates attachments before sending to the AI service.
 */
object AttachmentValidator {
    const val MAX_SIZE_BYTES = 10L * 1024 * 1024 // 10 MB
    val ALLOWED_MIME_TYPES = setOf(
        "application/pdf",
        "image/png",
        "image/jpeg",
        "application/step",
        "application/stp",
        "model/stl",
        "model/obj",
        "text/plain",
        "text/markdown",
    )

    fun validate(attachment: Attachment): ValidationResult {
        if (attachment.sizeBytes > MAX_SIZE_BYTES) {
            return ValidationResult.Invalid(
                "File '${attachment.name}' exceeds ${MAX_SIZE_BYTES / 1024 / 1024} MB limit " +
                    "(actual: ${attachment.sizeBytes / 1024} KB)",
            )
        }
        if (attachment.mimeType !in ALLOWED_MIME_TYPES) {
            return ValidationResult.Invalid(
                "File type '${attachment.mimeType}' is not supported. " +
                    "Allowed: ${ALLOWED_MIME_TYPES.joinToString()}",
            )
        }
        return ValidationResult.Valid
    }
}

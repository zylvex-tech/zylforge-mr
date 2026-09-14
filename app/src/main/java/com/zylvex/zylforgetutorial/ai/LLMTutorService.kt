package com.zylvex.zylforgetutorial.ai

import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

/**
 * Production AI tutor service supporting multiple LLM providers.
 *
 * Supports:
 * - OpenAI-compatible APIs (OpenAI, Together, Groq, local Ollama/vLLM)
 * - Anthropic Claude API
 *
 * Falls back to [SuperIntelligentAiTutorService] on network error.
 * Configuration via constructor parameters (set from BuildConfig in Koin module).
 */
class LLMTutorService(
    private val apiKey: String,
    private val baseUrl: String = "https://api.openai.com/v1",
    private val model: String = "gpt-4o",
    private val provider: String = "openai", // "openai" or "anthropic"
) : AiTutorService {

    companion object {
        private const val TAG = "LLMTutorService"
        private const val MAX_HISTORY = 10
        private const val MAX_TOKENS = 2048
        private const val TEMPERATURE = 0.7
        private const val CONNECT_TIMEOUT_MS = 15_000
        private const val READ_TIMEOUT_MS = 60_000
    }

    private val conversationHistory = mutableListOf<ChatMessage>()
    private val fallbackService = SuperIntelligentAiTutorService()

    data class ChatMessage(val role: String, val content: String)

    override suspend fun sendMessage(
        message: String,
        attachments: List<Attachment>,
    ): AiResponse {
        if (apiKey.isBlank()) {
            return fallbackService.sendMessage(message, attachments)
        }

        conversationHistory.add(ChatMessage("user", message))

        return try {
            val response = withContext(Dispatchers.IO) {
                when (provider) {
                    "anthropic" -> callAnthropicAPI(message)
                    else -> callOpenAIAPI()
                }
            }
            conversationHistory.add(ChatMessage("assistant", response))
            AiResponse(content = response, isSuccessful = true)
        } catch (e: Exception) {
            SafeLog.e(TAG, "LLM call failed, falling back to keyword engine", e)
            conversationHistory.removeAt(conversationHistory.lastIndex)
            fallbackService.sendMessage(message, attachments)
        }
    }

    override suspend fun streamMessage(
        message: String,
        attachments: List<Attachment>,
    ): Flow<AiChunk> = flow {
        if (apiKey.isBlank()) {
            fallbackService.streamMessage(message, attachments).collect { emit(it) }
            return@flow
        }

        conversationHistory.add(ChatMessage("user", message))

        try {
            val fullResponse = withContext(Dispatchers.IO) {
                when (provider) {
                    "anthropic" -> callAnthropicAPI(message)
                    else -> callOpenAIAPI()
                }
            }
            conversationHistory.add(ChatMessage("assistant", fullResponse))

            // Emit in chunks for streaming effect
            val words = fullResponse.split(Regex("(?<=\\s)"))
            for (word in words) {
                emit(AiChunk(text = word, isFinal = false))
            }
            emit(AiChunk(text = "", isFinal = true))
        } catch (e: Exception) {
            SafeLog.e(TAG, "LLM stream failed, falling back", e)
            conversationHistory.removeAt(conversationHistory.lastIndex)
            fallbackService.streamMessage(message, attachments).collect { emit(it) }
        }
    }

    override fun isAvailable(): Boolean = apiKey.isNotBlank()

    override fun getRemainingQuota(): Int = if (apiKey.isNotBlank()) Int.MAX_VALUE else 10

    // ── OpenAI-compatible API ───────────────────────────────────────────

    private fun callOpenAIAPI(): String {
        val url = URL("$baseUrl/chat/completions")
        val body = JSONObject().apply {
            put("model", model)
            put("messages", buildOpenAIMessages())
            put("max_tokens", MAX_TOKENS)
            put("temperature", TEMPERATURE)
        }

        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Authorization", "Bearer $apiKey")
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            doOutput = true
        }

        return try {
            OutputStreamWriter(conn.outputStream).use { it.write(body.toString()) }
            val responseCode = conn.responseCode
            val stream = if (responseCode in 200..299) conn.inputStream else conn.errorStream
            val responseText = BufferedReader(InputStreamReader(stream)).use { it.readText() }

            if (responseCode !in 200..299) {
                throw RuntimeException("OpenAI API error $responseCode: $responseText")
            }

            val json = JSONObject(responseText)
            json.getJSONArray("choices")
                .getJSONObject(0)
                .getJSONObject("message")
                .getString("content")
                .trim()
        } finally {
            conn.disconnect()
        }
    }

    private fun buildOpenAIMessages(): JSONArray {
        val messages = JSONArray()
        messages.put(JSONObject().apply {
            put("role", "system")
            put("content", SuperIntelligentAiTutorService.SYSTEM_PROMPT)
        })
        conversationHistory.takeLast(MAX_HISTORY).forEach { msg ->
            messages.put(JSONObject().apply {
                put("role", msg.role)
                put("content", msg.content)
            })
        }
        return messages
    }

    // ── Anthropic API ──────────────────────────────────────────────────

    private fun callAnthropicAPI(userMessage: String): String {
        val url = URL("https://api.anthropic.com/v1/messages")
        val body = JSONObject().apply {
            put("model", model.ifBlank { "claude-sonnet-4-20250514" })
            put("max_tokens", MAX_TOKENS)
            put("system", SuperIntelligentAiTutorService.SYSTEM_PROMPT)
            put("messages", buildAnthropicMessages())
        }

        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("x-api-key", apiKey)
            setRequestProperty("anthropic-version", "2023-06-01")
            connectTimeout = CONNECT_TIMEOUT_MS
            readTimeout = READ_TIMEOUT_MS
            doOutput = true
        }

        return try {
            OutputStreamWriter(conn.outputStream).use { it.write(body.toString()) }
            val responseCode = conn.responseCode
            val stream = if (responseCode in 200..299) conn.inputStream else conn.errorStream
            val responseText = BufferedReader(InputStreamReader(stream)).use { it.readText() }

            if (responseCode !in 200..299) {
                throw RuntimeException("Anthropic API error $responseCode: $responseText")
            }

            val json = JSONObject(responseText)
            json.getJSONArray("content")
                .getJSONObject(0)
                .getString("text")
                .trim()
        } finally {
            conn.disconnect()
        }
    }

    private fun buildAnthropicMessages(): JSONArray {
        val messages = JSONArray()
        conversationHistory.takeLast(MAX_HISTORY).forEach { msg ->
            messages.put(JSONObject().apply {
                put("role", msg.role)
                put("content", msg.content)
            })
        }
        return messages
    }
}

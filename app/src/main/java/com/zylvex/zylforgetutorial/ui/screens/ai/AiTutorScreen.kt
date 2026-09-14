package com.zylvex.zylforgetutorial.ui.screens.ai

import android.Manifest
import android.content.Intent
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.Psychology
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ai.Attachment
import com.zylvex.zylforgetutorial.ai.AiTutorService
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import kotlinx.coroutines.launch
import org.koin.compose.koinInject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Represents a single chat message in the AI tutor conversation. */
data class ChatMessage(
    val id: String = System.currentTimeMillis().toString() + "_" + (Math.random() * 1000).toInt(),
    val content: String,
    val isFromUser: Boolean,
    val timestamp: Long = System.currentTimeMillis(),
    val attachmentName: String? = null,
)

/**
 * Super-intelligent AI Engineer screen with conversation memory,
 * curriculum-aware tutoring, and modern glassmorphic UI.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AiTutorScreen(
    onNavigateBack: () -> Unit,
    onNavigateToModelling: () -> Unit = {},
    onNavigateToLesson: (String) -> Unit = {},
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val messages = remember { mutableStateListOf<ChatMessage>() }
    var inputText by remember { mutableStateOf("") }
    var isListening by remember { mutableStateOf(false) }
    var isProcessing by remember { mutableStateOf(false) }
    var attachedFileName by remember { mutableStateOf<String?>(null) }
    val listState = rememberLazyListState()

    // The AI tutor service — injected via Koin, swappable for production LLM
    val tutorService: AiTutorService = koinInject()

    // Speech recognizer
    val speechRecognizer = remember { SpeechRecognizer.createSpeechRecognizer(context) }
    var hasAudioPermission by remember { mutableStateOf(false) }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted -> hasAudioPermission = granted }

    val filePickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.GetContent()
    ) { uri ->
        uri?.let {
            val name = it.lastPathSegment ?: "uploaded_file"
            attachedFileName = name
        }
    }

    // Set up speech recognition listener
    DisposableEffect(Unit) {
        val listener = object : RecognitionListener {
            override fun onResults(results: android.os.Bundle?) {
                val matches = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val text = matches?.firstOrNull() ?: ""
                if (text.isNotEmpty()) {
                    inputText = if (inputText.isNotEmpty()) "$inputText $text" else text
                }
                isListening = false
            }
            override fun onPartialResults(partialResults: android.os.Bundle?) {
                val matches = partialResults?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                val text = matches?.firstOrNull() ?: ""
                if (text.isNotEmpty()) {
                    inputText = text
                }
            }
            override fun onError(error: Int) {
                isListening = false
                when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH -> {}
                    SpeechRecognizer.ERROR_AUDIO -> {
                        messages.add(ChatMessage(
                            content = "⚠️ Audio recording error. Please check your microphone and try again.",
                            isFromUser = false,
                        ))
                    }
                    SpeechRecognizer.ERROR_CLIENT -> {
                        messages.add(ChatMessage(
                            content = "⚠️ Microphone permission denied. Please grant microphone access in Settings to use voice input.",
                            isFromUser = false,
                        ))
                    }
                }
            }
            override fun onReadyForSpeech(params: android.os.Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(rmsdB: Float) {}
            override fun onBufferReceived(buffer: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onEvent(eventType: Int, params: android.os.Bundle?) {}
        }
        speechRecognizer.setRecognitionListener(listener)
        onDispose { speechRecognizer.destroy() }
    }

    // Scroll to bottom when new messages arrive
    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size - 1)
        }
    }

    // Welcome message on first load
    LaunchedEffect(Unit) {
        if (messages.isEmpty()) {
            messages.add(ChatMessage(
                content = "👋 Hello! I'm your **ZylForge AI Engineer** — your personal CAD and manufacturing tutor.\n\n" +
                    "I can help you with:\n" +
                    "• 📐 CAD operations (extrude, boolean, fillet, loft, sweep...)\n" +
                    "• 🧪 Engineering analysis (FEA, materials, safety factors)\n" +
                    "• 🏭 Manufacturing (CAM, CNC, G-code, toolpaths)\n" +
                    "• 🎓 Curriculum guidance across all 3 tiers\n\n" +
                    "Try asking me anything — I provide detailed, accurate engineering guidance!",
                isFromUser = false,
            ))
        }
    }

    fun sendMessage() {
        val text = inputText.trim()
        if (text.isEmpty()) return

        val attachmentList = if (attachedFileName != null) {
            listOf(Attachment(name = attachedFileName!!, mimeType = "application/octet-stream", sizeBytes = 0))
        } else emptyList()

        messages.add(ChatMessage(content = text, isFromUser = true, attachmentName = attachedFileName))
        inputText = ""
        attachedFileName = null
        isProcessing = true

        scope.launch {
            try {
                val response = tutorService.sendMessage(text, attachmentList)
                messages.add(ChatMessage(
                    content = if (response.isSuccessful) response.content else "⚠️ ${response.error}",
                    isFromUser = false,
                ))
            } catch (e: Exception) {
                messages.add(ChatMessage(
                    content = "⚠️ Something went wrong. Please try again.",
                    isFromUser = false,
                ))
            } finally {
                isProcessing = false
            }
        }
    }

    fun toggleDictation() {
        if (isListening) {
            speechRecognizer.stopListening()
            isListening = false
        } else {
            if (!hasAudioPermission) {
                permissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                return
            }
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            }
            speechRecognizer.startListening(intent)
            isListening = true
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .background(
                                    Brush.radialGradient(
                                        colors = listOf(ZfTeal.copy(alpha = 0.3f), Color.Transparent),
                                    ),
                                    shape = CircleShape,
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Filled.Psychology,
                                contentDescription = null,
                                tint = ZfTeal,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(
                                "AI Engineer",
                                fontWeight = FontWeight.Bold,
                                style = MaterialTheme.typography.titleMedium,
                            )
                            Text(
                                if (isListening) "🎤 Listening..." else "ZylForge CAD Tutor",
                                style = MaterialTheme.typography.bodySmall,
                                color = if (isListening) ZfTeal else ZfZinc400,
                            )
                        }
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Filled.Close, contentDescription = "Close")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ZfZinc900.copy(alpha = 0.95f),
                    titleContentColor = ZfZinc200,
                ),
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(ZfZinc950)
                .padding(innerPadding)
                .imePadding(),
        ) {
            // Chat messages
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(messages, key = { it.id }) { message ->
                    ChatBubble(
                        message = message,
                        onNavigateToModelling = onNavigateToModelling,
                        onNavigateToLesson = onNavigateToLesson,
                    )
                }
                if (isProcessing) {
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Start,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(32.dp)
                                    .clip(CircleShape)
                                    .background(ZfTeal.copy(alpha = 0.2f)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    Icons.Filled.Psychology,
                                    contentDescription = null,
                                    tint = ZfTeal,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                            Spacer(modifier = Modifier.width(8.dp))
                            Surface(
                                shape = RoundedCornerShape(16.dp, 16.dp, 16.dp, 4.dp),
                                color = ZfZinc800,
                                modifier = Modifier.widthIn(max = 200.dp),
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(16.dp),
                                        strokeWidth = 2.dp,
                                        color = ZfTeal,
                                    )
                                    Text(
                                        "Analysing...",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = ZfZinc400,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Attached file indicator
            AnimatedVisibility(
                visible = attachedFileName != null,
                enter = slideInVertically() + fadeIn(),
                exit = slideOutVertically() + fadeOut(),
            ) {
                Surface(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                    color = ZfTeal.copy(alpha = 0.1f),
                    shape = RoundedCornerShape(8.dp),
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            Icons.Filled.AttachFile,
                            contentDescription = null,
                            tint = ZfTeal,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = attachedFileName ?: "",
                            style = MaterialTheme.typography.bodySmall,
                            color = ZfZinc200,
                            modifier = Modifier.weight(1f),
                        )
                        IconButton(
                            onClick = { attachedFileName = null },
                            modifier = Modifier.size(24.dp),
                        ) {
                            Icon(Icons.Filled.Close, contentDescription = "Remove", modifier = Modifier.size(16.dp), tint = ZfZinc400)
                        }
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
            }

            // Quick action chips
            if (messages.size <= 1 && !isProcessing) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    listOf("Extrusion", "Boolean ops", "Materials", "FEA").forEach { topic ->
                        Surface(
                            onClick = {
                                inputText = "Explain $topic"
                                sendMessage()
                            },
                            shape = RoundedCornerShape(16.dp),
                            color = ZfZinc800,
                        ) {
                            Text(
                                topic,
                                style = MaterialTheme.typography.labelMedium,
                                color = ZfTeal,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                            )
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
            }

            // Input area
            Surface(
                modifier = Modifier.fillMaxWidth().navigationBarsPadding(),
                color = ZfZinc900.copy(alpha = 0.95f),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.Bottom,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    // Attach button
                    IconButton(
                        onClick = { filePickerLauncher.launch("*/*") },
                        modifier = Modifier.size(40.dp),
                    ) {
                        Icon(
                            Icons.Filled.AttachFile,
                            contentDescription = "Attach file",
                            tint = ZfZinc400,
                        )
                    }

                    // Text input
                    OutlinedTextField(
                        value = inputText,
                        onValueChange = { inputText = it },
                        modifier = Modifier.weight(1f),
                        placeholder = {
                            Text(
                                if (isListening) "Listening..." else "Ask your AI Engineer...",
                                color = ZfZinc700,
                            )
                        },
                        shape = RoundedCornerShape(24.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = ZfTeal,
                            unfocusedBorderColor = ZfZinc700.copy(alpha = 0.3f),
                            focusedContainerColor = ZfZinc800.copy(alpha = 0.3f),
                            unfocusedContainerColor = ZfZinc800.copy(alpha = 0.15f),
                            focusedTextColor = ZfZinc200,
                            unfocusedTextColor = ZfZinc200,
                        ),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                        keyboardActions = KeyboardActions(onSend = { sendMessage() }),
                        maxLines = 4,
                    )

                    // Mic / Send button
                    if (inputText.isNotBlank()) {
                        FloatingActionButton(
                            onClick = { sendMessage() },
                            modifier = Modifier.size(40.dp),
                            containerColor = ZfTeal,
                            contentColor = ZfZinc950,
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", modifier = Modifier.size(20.dp))
                        }
                    } else {
                        FloatingActionButton(
                            onClick = { toggleDictation() },
                            modifier = Modifier.size(40.dp),
                            containerColor = if (isListening)
                                MaterialTheme.colorScheme.error
                            else
                                ZfZinc800,
                            contentColor = if (isListening)
                                MaterialTheme.colorScheme.onError
                            else
                                ZfTeal,
                        ) {
                            Icon(
                                if (isListening) Icons.Filled.Stop else Icons.Filled.Mic,
                                contentDescription = if (isListening) "Stop listening" else "Voice input",
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ChatBubble(
    message: ChatMessage,
    onNavigateToModelling: () -> Unit,
    onNavigateToLesson: (String) -> Unit,
) {
    val isUser = message.isFromUser
    val timeFormat = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start,
    ) {
        if (!isUser) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(CircleShape)
                    .background(
                        Brush.radialGradient(
                            colors = listOf(ZfTeal.copy(alpha = 0.3f), ZfTeal.copy(alpha = 0.05f)),
                        ),
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    Icons.Filled.Psychology,
                    contentDescription = null,
                    tint = ZfTeal,
                    modifier = Modifier.size(18.dp),
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
        }

        Column(
            horizontalAlignment = if (isUser) Alignment.End else Alignment.Start,
            modifier = Modifier.widthIn(max = 320.dp),
        ) {
            Surface(
                shape = if (isUser)
                    RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp)
                else
                    RoundedCornerShape(16.dp, 16.dp, 16.dp, 4.dp),
                color = if (isUser)
                    ZfTealDark
                else
                    ZfZinc800,
            ) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)) {
                    if (message.attachmentName != null) {
                        Text(
                            "📎 ${message.attachmentName}",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (isUser) ZfZinc200.copy(alpha = 0.7f) else ZfZinc400,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                    }
                    // Render content with basic markdown-like formatting
                    message.content.lines().forEach { line ->
                        when {
                            line.startsWith("**") && line.endsWith("**") -> {
                                Text(
                                    text = line.removeSurrounding("**"),
                                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                                    color = if (isUser) ZfZinc200 else ZfZinc200,
                                )
                            }
                            line.startsWith("• ") || line.startsWith("- ") -> {
                                Text(
                                    text = line,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = if (isUser) ZfZinc200.copy(alpha = 0.9f) else ZfZinc400,
                                    modifier = Modifier.padding(start = 4.dp),
                                )
                            }
                            line.startsWith("📖") -> {
                                // Lesson reference - make it tappable
                                val lessonId = line.substringAfter("lesson: ", "").substringBefore(" ").trim()
                                Surface(
                                    onClick = { if (lessonId.isNotEmpty()) onNavigateToLesson(lessonId) },
                                    shape = RoundedCornerShape(4.dp),
                                    color = ZfTeal.copy(alpha = 0.1f),
                                    modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                                ) {
                                    Text(
                                        text = line,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = ZfTeal,
                                        modifier = Modifier.padding(6.dp),
                                    )
                                }
                            }
                            line.isBlank() -> Spacer(Modifier.height(4.dp))
                            else -> {
                                Text(
                                    text = line,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = if (isUser) ZfZinc200 else ZfZinc400,
                                )
                            }
                        }
                    }
                }
            }
            Text(
                text = timeFormat.format(Date(message.timestamp)),
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700.copy(alpha = 0.5f),
                modifier = Modifier.padding(top = 2.dp, start = 4.dp, end = 4.dp),
            )
        }

        if (isUser) {
            Spacer(modifier = Modifier.width(8.dp))
        }
    }
}

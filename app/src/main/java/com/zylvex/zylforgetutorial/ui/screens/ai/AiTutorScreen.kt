package com.zylvex.zylforgetutorial.ui.screens.ai

import android.Manifest
import android.content.Intent
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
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
import androidx.compose.material.icons.filled.Stop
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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.components.DemoModeBanner
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Represents a single chat message in the AI tutor conversation. */
data class ChatMessage(
    val id: String = System.currentTimeMillis().toString(),
    val content: String,
    val isFromUser: Boolean,
    val timestamp: Long = System.currentTimeMillis(),
    val attachmentName: String? = null,
)

/**
 * Production-grade AI Tutor screen with chat interface, file upload,
 * speech-to-text dictation, and live conversation indicators.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AiTutorScreen(
    onNavigateBack: () -> Unit,
) {
    val context = LocalContext.current
    val messages = remember { mutableStateListOf<ChatMessage>() }
    var inputText by remember { mutableStateOf("") }
    var isListening by remember { mutableStateOf(false) }
    var isProcessing by remember { mutableStateOf(false) }
    var attachedFileName by remember { mutableStateOf<String?>(null) }
    val listState = rememberLazyListState()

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
            // In production: read file content and send to AI backend
            messages.add(ChatMessage(
                content = "📎 Attached: $name\n\nI've received your file. In production, this would be analyzed by the AI engine. For now, describe what you'd like to know about it and I'll help guide you.",
                isFromUser = false,
            ))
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
                    SpeechRecognizer.ERROR_NO_MATCH -> {
                        // No speech detected, silently continue
                    }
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
                content = "👋 Hello! I'm your ZylForge AI Tutor.\n\nI can help you with:\n• Understanding CAD concepts and operations\n• Explaining engineering principles\n• Guiding you through exercises\n• Answering questions about geometry and design\n\nYou can type, use voice input 🎤, or attach files 📎. What would you like to learn?",
                isFromUser = false,
            ))
        }
    }

    fun sendMessage() {
        val text = inputText.trim()
        if (text.isEmpty()) return

        messages.add(ChatMessage(content = text, isFromUser = true, attachmentName = attachedFileName))
        inputText = ""
        attachedFileName = null
        isProcessing = true

        // Simulate AI response (in production: call AI backend via egress-guarded HTTP)
        val response = generateTutorResponse(text)
        messages.add(ChatMessage(content = response, isFromUser = false))
        isProcessing = false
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
                    Column {
                        Text("AI Tutor", fontWeight = FontWeight.Bold)
                        if (isListening) {
                            Text(
                                "Listening...",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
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
                    containerColor = MaterialTheme.colorScheme.surface,
                    titleContentColor = MaterialTheme.colorScheme.onSurface,
                ),
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .imePadding(),
        ) {
            DemoModeBanner(
                message = "Demo mode — responses are pre-built. No AI backend connected.",
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
            )

            // Chat messages
            LazyColumn(
                state = listState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                items(messages, key = { it.id }) { message ->
                    ChatBubble(message = message)
                }
                if (isProcessing) {
                    item {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Start,
                        ) {
                            Surface(
                                shape = RoundedCornerShape(16.dp, 16.dp, 16.dp, 4.dp),
                                color = MaterialTheme.colorScheme.surfaceVariant,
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
                                        color = MaterialTheme.colorScheme.primary,
                                    )
                                    Text("Thinking...", style = MaterialTheme.typography.bodyMedium)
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
                    color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.3f),
                    shape = RoundedCornerShape(8.dp),
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            Icons.Filled.AttachFile,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = attachedFileName ?: "",
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.weight(1f),
                        )
                        IconButton(
                            onClick = { attachedFileName = null },
                            modifier = Modifier.size(24.dp),
                        ) {
                            Icon(Icons.Filled.Close, contentDescription = "Remove", modifier = Modifier.size(16.dp))
                        }
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
            }

            // Input area
            Surface(
                modifier = Modifier.fillMaxWidth().navigationBarsPadding(),
                color = MaterialTheme.colorScheme.surface,
                shadowElevation = 8.dp,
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
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }

                    // Text input
                    OutlinedTextField(
                        value = inputText,
                        onValueChange = { inputText = it },
                        modifier = Modifier.weight(1f),
                        placeholder = {
                            Text(
                                if (isListening) "Listening..." else "Ask anything...",
                                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                            )
                        },
                        shape = RoundedCornerShape(24.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = MaterialTheme.colorScheme.primary,
                            unfocusedBorderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.3f),
                            focusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f),
                            unfocusedContainerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.15f),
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
                            containerColor = MaterialTheme.colorScheme.primary,
                            contentColor = MaterialTheme.colorScheme.onPrimary,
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
                                MaterialTheme.colorScheme.secondaryContainer,
                            contentColor = if (isListening)
                                MaterialTheme.colorScheme.onError
                            else
                                MaterialTheme.colorScheme.onSecondaryContainer,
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
private fun ChatBubble(message: ChatMessage) {
    val isUser = message.isFromUser
    val timeFormat = remember { SimpleDateFormat("HH:mm", Locale.getDefault()) }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start,
    ) {
        if (!isUser) {
            // AI avatar
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.primary),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    "Z",
                    color = MaterialTheme.colorScheme.onPrimary,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
        }

        Column(
            horizontalAlignment = if (isUser) Alignment.End else Alignment.Start,
            modifier = Modifier.widthIn(max = 300.dp),
        ) {
            Surface(
                shape = if (isUser)
                    RoundedCornerShape(16.dp, 16.dp, 4.dp, 16.dp)
                else
                    RoundedCornerShape(16.dp, 16.dp, 16.dp, 4.dp),
                color = if (isUser)
                    MaterialTheme.colorScheme.primary
                else
                    MaterialTheme.colorScheme.surfaceVariant,
                tonalElevation = if (isUser) 0.dp else 1.dp,
            ) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)) {
                    if (message.attachmentName != null) {
                        Text(
                            "📎 ${message.attachmentName}",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (isUser)
                                MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.7f)
                            else
                                MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                    }
                    Text(
                        text = message.content,
                        style = MaterialTheme.typography.bodyMedium,
                        color = if (isUser)
                            MaterialTheme.colorScheme.onPrimary
                        else
                            MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Text(
                text = timeFormat.format(Date(message.timestamp)),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                modifier = Modifier.padding(top = 2.dp, start = 4.dp, end = 4.dp),
            )
        }

        if (isUser) {
            Spacer(modifier = Modifier.width(8.dp))
        }
    }
}

/**
 * Local response generation for the AI tutor.
 * In production, this would call the AI backend through EgressGuard.
 * These are educational scaffolding responses, not authoritative CAD engine answers.
 */
private fun generateTutorResponse(userMessage: String): String {
    val lower = userMessage.lowercase()

    return when {
        lower.contains("extrude") || lower.contains("extrusion") ->
            "Extrusion is one of the most fundamental CAD operations. It takes a 2D sketch profile and extends it along a perpendicular path to create a 3D solid.\n\n" +
            "Key parameters:\n" +
            "• Distance: how far the profile extends\n" +
            "• Direction: perpendicular to the sketch plane by default\n" +
            "• Draft angle: optional taper for moulding\n\n" +
            "In the ZylForge modelling screen, you can try the Extrude operation with different parameters. " +
            "The 3D viewport shows a Three.js geometry preview — the actual kernel-validated geometry is produced by the CAD engine.\n\n" +
            "Would you like me to explain any of these parameters in more detail?"

        lower.contains("coordinate") || lower.contains("axis") || lower.contains("axes") ->
            "3D coordinate systems are the foundation of CAD. Every point in space is defined by three values: (X, Y, Z).\n\n" +
            "• X-axis: typically left-right\n" +
            "• Y-axis: typically up-down\n" +
            "• Z-axis: typically depth (towards/away from you)\n" +
            "• Origin: (0, 0, 0) — where all axes intersect\n\n" +
            "In ZylForge, the 3D viewport uses a right-handed coordinate system. " +
            "The Learn section has a full lesson on coordinate systems with interactive examples.\n\n" +
            "Shall I walk you through locating a specific point?"

        lower.contains("boolean") || lower.contains("union") || lower.contains("subtract") || lower.contains("intersect") ->
            "Boolean operations combine two or more solids into one:\n\n" +
            "• Union: merges two solids into one\n" +
            "• Subtraction: cuts one solid from another\n" +
            "• Intersection: keeps only the overlapping volume\n\n" +
            "These are powerful for creating complex shapes from simpler ones. " +
            "Think of it like sculpting — you add material (union), carve away (subtract), or find the common space (intersect).\n\n" +
            "Try creating two overlapping boxes in the Modelling screen and applying a boolean operation!"

        lower.contains("fillet") || lower.contains("round") || lower.contains("edge") ->
            "A fillet rounds off sharp edges of a solid. This is both aesthetic and functional:\n\n" +
            "• Stress concentration is reduced at rounded corners\n" +
            "• Parts are easier to manufacture\n" +
            "• The result looks more polished\n\n" +
            "Parameters:\n" +
            "• Radius: how much to round\n" +
            "• Edge selection: which edges to fillet\n\n" +
            "In ZylForge, the Fillet operation is available in the Modelling screen. " +
            "The Three.js viewport shows a preview; the actual kernel operation uses OCCT's BRepFilletAPI."

        lower.contains("material") || lower.contains("steel") || lower.contains("aluminum") ->
            "Material selection is critical in engineering design. ZylForge's Materials library includes common engineering materials:\n\n" +
            "• Steel (various grades): high strength, heavy\n" +
            "• Aluminium alloys: lightweight, corrosion-resistant\n" +
            "• Titanium: excellent strength-to-weight ratio\n" +
            "• Polymers: for prototyping and non-structural parts\n\n" +
            "Each material has properties like density, yield strength, and thermal conductivity. " +
            "Check the Materials tab to explore the full library.\n\n" +
            "What specific material properties are you interested in?"

        lower.contains("help") || lower.contains("how") || lower.contains("what can") ->
            "I can help you with many CAD and engineering topics! Here are some things I'm good at:\n\n" +
            "🔧 Modelling: extrude, fillet, boolean, loft, sweep, and more\n" +
            "📐 Geometry: coordinates, planes, curves, surfaces\n" +
            "🧪 Materials: selection, properties, applications\n" +
            "📏 Units: SI system, conversions, best practices\n" +
            "🎓 Exercises: guided problems with explanations\n\n" +
            "You can also:\n" +
            "• 📎 Attach files (STEP, STL, images) for analysis\n" +
            "• 🎤 Use voice input for hands-free questions\n" +
            "• Ask about any lesson in the Learn section\n\n" +
            "Just ask anything — I'm here to help!"

        lower.contains("hello") || lower.contains("hi") || lower.contains("hey") ->
            "Hey there! 👋 Welcome to ZylForge. I'm your AI tutor, ready to help you learn CAD and engineering.\n\n" +
            "Where would you like to start? I can:\n" +
            "• Explain a concept (try: \"What is extrusion?\")\n" +
            "• Help with an exercise\n" +
            "• Show you around the app\n" +
            "• Answer any engineering question"

        lower.contains("unit") || lower.contains("si") || lower.contains("metric") ->
            "The International System of Units (SI) is the standard in engineering:\n\n" +
            "• Length: metre (m), often millimetre (mm) in CAD\n" +
            "• Mass: kilogram (kg)\n" +
            "• Time: second (s)\n" +
            "• Temperature: kelvin (K) or degrees Celsius (°C)\n\n" +
            "Common conversions:\n" +
            "• 1 m = 1000 mm = 100 cm\n" +
            "• 1 inch = 25.4 mm\n" +
            "• 1 foot = 304.8 mm\n\n" +
            "⚠️ Unit consistency is critical in CAD. Always verify your units before modelling!"

        lower.contains("loft") || lower.contains("sweep") ->
            "Loft and sweep are advanced modelling operations:\n\n" +
            "🔹 Loft: Creates a solid by blending between two or more cross-section profiles. " +
            "Think of it as morphing from one shape to another along a path.\n\n" +
            "🔹 Sweep: Moves a cross-section profile along a path curve. " +
            "Like squeezing toothpaste — the shape follows the path.\n\n" +
            "Both are available in ZylForge's Modelling screen. " +
            "Loft is great for organic shapes; sweep is ideal for pipes and rails."

        else ->
            "That's an interesting question! Let me think about it...\n\n" +
            "While I don't have a specific pre-built answer for that, here's how I can help:\n\n" +
            "1. Check the **Learn** section — it has structured lessons on CAD fundamentals\n" +
            "2. Try the **Modelling** screen to explore operations hands-on\n" +
            "3. The **Materials** library covers engineering material properties\n" +
            "4. The **Help Guide** (accessible from Settings) has detailed documentation\n\n" +
            "Can you rephrase your question or ask about a specific topic? " +
            "I'm most helpful with CAD operations, geometry, materials, and engineering concepts."
    }
}

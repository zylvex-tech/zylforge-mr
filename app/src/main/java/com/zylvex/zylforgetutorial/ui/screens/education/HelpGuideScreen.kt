package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.filled.Book
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.Help
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/**
 * Comprehensive help guide that explains every feature of the ZylForge app.
 * Searchable, expandable, organized by category.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HelpGuideScreen(
    onNavigateBack: () -> Unit,
    onNavigateToDoc: (String) -> Unit,
) {
    var searchQuery by remember { mutableStateOf("") }

    val allSections = remember { buildHelpSections() }
    val filteredSections = remember(searchQuery) {
        if (searchQuery.isBlank()) allSections
        else allSections.mapNotNull { section ->
            val matchesTitle = section.title.contains(searchQuery, ignoreCase = true)
            val matchesItems = section.items.any {
                it.title.contains(searchQuery, ignoreCase = true) ||
                it.description.contains(searchQuery, ignoreCase = true)
            }
            if (matchesTitle || matchesItems) section else null
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Help Guide", fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface,
                ),
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            // Search bar
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 8.dp),
                placeholder = { Text("Search features and help topics...") },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                singleLine = true,
                shape = RoundedCornerShape(12.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MaterialTheme.colorScheme.primary,
                    unfocusedBorderColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.3f),
                ),
            )

            if (filteredSections.isEmpty()) {
                Column(
                    modifier = Modifier.fillMaxSize().padding(32.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Icon(
                        Icons.AutoMirrored.Filled.Help,
                        contentDescription = null,
                        modifier = Modifier.size(48.dp),
                        tint = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.5f),
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Text(
                        "No results found",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        "Try different keywords or browse the categories below",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.7f),
                    )
                }
            } else {
                LazyColumn(
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    filteredSections.forEach { section ->
                        item(key = "header_${section.title}") {
                            HelpSectionHeader(section)
                        }
                        items(section.items, key = { "${section.title}_${it.title}" }) { item ->
                            HelpItemCard(item)
                        }
                        item(key = "spacer_${section.title}") {
                            Spacer(modifier = Modifier.height(8.dp))
                        }
                    }
                    item { Spacer(modifier = Modifier.height(16.dp)) }
                }
            }
        }
    }
}

@Composable
private fun HelpSectionHeader(section: HelpSection) {
    Row(
        modifier = Modifier.padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Icon(
            section.icon,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
            modifier = Modifier.size(20.dp),
        )
        Text(
            text = section.title,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.primary,
        )
    }
}

@Composable
private fun HelpItemCard(item: HelpItem) {
    var expanded by remember { mutableStateOf(false) }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { expanded = !expanded },
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
        ),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = item.title,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Text(
                        text = item.summary,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Icon(
                    if (expanded) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                    contentDescription = if (expanded) "Collapse" else "Expand",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            AnimatedVisibility(
                visible = expanded,
                enter = expandVertically(),
                exit = shrinkVertically(),
            ) {
                Column(modifier = Modifier.padding(top = 12.dp)) {
                    Text(
                        text = item.description,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    if (item.steps.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        item.steps.forEachIndexed { index, step ->
                            Row(
                                modifier = Modifier.padding(vertical = 2.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(4.dp),
                                    color = MaterialTheme.colorScheme.primary.copy(alpha = 0.15f),
                                    modifier = Modifier.size(20.dp),
                                ) {
                                    Text(
                                        "${index + 1}",
                                        modifier = Modifier.padding(2.dp),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = MaterialTheme.colorScheme.primary,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                                Text(
                                    text = step,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                    if (item.tip != null) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.3f),
                        ) {
                            Row(
                                modifier = Modifier.padding(8.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(
                                    Icons.Filled.Lightbulb,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(16.dp),
                                )
                                Text(
                                    text = item.tip,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

// ── Data Models ────────────────────────────────────────────────────────

data class HelpSection(
    val title: String,
    val icon: ImageVector,
    val items: List<HelpItem>,
)

data class HelpItem(
    val title: String,
    val summary: String,
    val description: String,
    val steps: List<String> = emptyList(),
    val tip: String? = null,
)

// ── Help Content ───────────────────────────────────────────────────────

private fun buildHelpSections(): List<HelpSection> = listOf(
    HelpSection(
        title = "Getting Started",
        icon = Icons.Filled.School,
        items = listOf(
            HelpItem(
                title = "Welcome to ZylForge",
                summary = "Overview of the app and how to begin",
                description = "ZylForge is an engineering education platform that teaches CAD (Computer-Aided Design) through interactive lessons, 3D visualization, and hands-on exercises. The app is designed for students, engineers, and anyone interested in learning 3D modelling.",
                steps = listOf(
                    "Start with the Learn tab to explore structured learning paths",
                    "Each course has modules, and each module has lessons",
                    "Complete quizzes and exercises to track your progress",
                    "Use the AI Tutor for questions and guidance",
                    "Check My Progress to see your completion status",
                ),
                tip = "The app works completely offline — all content is bundled. No internet required for learning!",
            ),
            HelpItem(
                title = "Navigating the App",
                summary = "Understanding the bottom navigation bar",
                description = "The bottom bar has 5 main sections:\n• Learn: Browse courses and lessons\n• Features: See what ZylForge can do\n• Modelling: Interactive 3D modelling playground\n• AI Tutor: Ask questions and get help\n• Settings: Customize your experience",
                tip = "You can always tap the back arrow (←) at the top left to return to the previous screen.",
            ),
        ),
    ),
    HelpSection(
        title = "Learning",
        icon = Icons.Filled.Book,
        items = listOf(
            HelpItem(
                title = "Learning Paths",
                summary = "Structured curriculum from beginner to advanced",
                description = "A learning path is a complete curriculum. ZylForge currently offers the CAD Foundations path, which covers everything from coordinate systems to extrusion. Each path contains courses, which contain modules, which contain lessons.",
                steps = listOf(
                    "Open the Learn tab",
                    "Browse available courses",
                    "Tap a course to see its modules",
                    "Tap a module to see its lessons",
                    "Tap a lesson to start learning",
                ),
            ),
            HelpItem(
                title = "Lesson Types",
                summary = "Text, demonstrations, exercises, and quizzes",
                description = "Lessons are made up of sections:\n• Text: Explanations and reference material\n• Demonstration: Interactive 3D visualizations\n• Exercise: Hands-on tasks to complete\n• Quiz: Questions to test your understanding",
                tip = "Complete all sections in a lesson to mark it as done. Your progress is saved automatically!",
            ),
            HelpItem(
                title = "Quizzes",
                summary = "Test your knowledge with multiple-choice and numeric questions",
                description = "Quizzes appear within lessons and test your understanding. They can be multiple-choice, true/false, or numeric input. You'll see your score immediately after submitting. Don't worry — you can retake quizzes as many times as you need!",
                tip = "Read the explanation after each question, even if you got it right. It reinforces the learning.",
            ),
            HelpItem(
                title = "My Progress",
                summary = "Track your learning journey",
                description = "The Progress screen shows your completion status across all paths, courses, modules, and lessons. Green checkmarks indicate completed items. Your progress is stored locally and persists between app sessions.",
                steps = listOf(
                    "Open the Learn tab",
                    "Tap the chart icon in the top bar",
                    "Browse your completion status by path, course, and module",
                ),
            ),
        ),
    ),
    HelpSection(
        title = "3D Modelling",
        icon = Icons.Filled.ViewInAr,
        items = listOf(
            HelpItem(
                title = "The Modelling Playground",
                summary = "Create and manipulate 3D shapes interactively",
                description = "The Modelling tab gives you access to a 3D viewport where you can create and manipulate geometric shapes. This is powered by Three.js in a WebView, providing real-time 3D rendering. You can rotate, zoom, and pan the camera to inspect your creations.",
                steps = listOf(
                    "Open the Modelling tab",
                    "Choose an operation from the list (e.g., Box, Cylinder, Sphere)",
                    "Adjust parameters using the sliders",
                    "Watch the 3D preview update in real-time",
                    "Rotate the view by dragging, zoom with pinch",
                ),
                tip = "The 3D viewport shows Three.js geometry previews. The actual kernel-validated geometry is produced by the ZylForge CAD engine.",
            ),
            HelpItem(
                title = "Available Operations",
                summary = "26+ modelling operations from primitives to booleans",
                description = "ZylForge supports many modelling operations:\n\nPrimitives: Box, Cylinder, Sphere, Cone, Torus\nProfile-based: Extrude, Loft, Sweep\nModification: Fillet, Chamfer, Shell, Draft Angle\nBoolean: Union, Subtraction, Intersection\nTransform: Scale, Rotate, Offset, Mirror\nCleanup: Sew, Clean\nPatterns: Linear Pattern, Circular Pattern\nHole: Standard hole operations",
                tip = "Start with simple primitives (Box, Cylinder) before trying advanced operations (Loft, Sweep).",
            ),
            HelpItem(
                title = "Camera Controls",
                summary = "How to navigate the 3D viewport",
                description = "In the 3D viewport:\n• Drag with one finger to rotate the view\n• Pinch to zoom in/out\n• Drag with two fingers to pan\n• Double-tap to reset the camera view",
                tip = "If you lose your view, double-tap to reset the camera to the default position.",
            ),
        ),
    ),
    HelpSection(
        title = "AI Tutor",
        icon = Icons.AutoMirrored.Filled.Chat,
        items = listOf(
            HelpItem(
                title = "Chat with the AI Tutor",
                summary = "Ask questions about CAD, engineering, and the app",
                description = "The AI Tutor is your personal learning assistant. It can answer questions about CAD concepts, engineering principles, modelling operations, materials, and more. Just type your question and get an instant response!",
                steps = listOf(
                    "Open the AI Tutor tab",
                    "Type your question in the text field",
                    "Tap the Send button or press Enter",
                    "Read the response and ask follow-up questions",
                ),
                tip = "Try asking: 'What is extrusion?', 'How do booleans work?', or 'Explain fillet operations'",
            ),
            HelpItem(
                title = "Voice Input (Dictation)",
                summary = "Speak your questions instead of typing",
                description = "Don't want to type? Use voice input! Tap the microphone button and speak your question. The app will convert your speech to text using Android's built-in speech recognition. This requires microphone permission.",
                steps = listOf(
                    "Tap the microphone icon in the input area",
                    "Grant microphone permission when prompted",
                    "Speak your question clearly",
                    "The text appears in the input field",
                    "Tap Send to submit your question",
                ),
                tip = "Voice input works best in quiet environments with clear speech.",
            ),
            HelpItem(
                title = "File Upload",
                summary = "Attach files to your questions for analysis",
                description = "You can attach files (images, documents, STEP files) to share with the AI Tutor. Tap the attachment icon and select a file from your device. In the current version, the tutor acknowledges the file; future versions will provide detailed analysis.",
                steps = listOf(
                    "Tap the attachment (📎) icon",
                    "Select a file from your device",
                    "The file name appears above the input",
                    "Type your question about the file",
                    "Tap Send",
                ),
            ),
        ),
    ),
    HelpSection(
        title = "Customization",
        icon = Icons.Filled.Palette,
        items = listOf(
            HelpItem(
                title = "Color Themes",
                summary = "Choose from 5 beautiful colour palettes",
                description = "ZylForge offers 5 colour themes:\n• ZylForge (default): Zinc grey with teal accent\n• Midnight: Deep indigo with electric blue\n• Ocean: Navy with cyan\n• Forest: Dark emerald with gold accent\n• Sunset: Warm burgundy with amber\n\nEach theme has both dark and light variants.",
                steps = listOf(
                    "Open Settings",
                    "Find the Appearance section",
                    "Tap your preferred theme",
                    "The app updates immediately",
                ),
            ),
            HelpItem(
                title = "Dark and Light Mode",
                summary = "Switch between dark and light appearance",
                description = "In addition to colour themes, you can choose dark mode, light mode, or follow your system setting. Dark mode is easier on the eyes in low-light environments; light mode is better for bright environments.",
                steps = listOf(
                    "Open Settings",
                    "Find the Appearance section",
                    "Choose System, Light, or Dark",
                ),
            ),
            HelpItem(
                title = "Data Sovereignty",
                summary = "Control whether the app can send data externally",
                description = "ZylForge respects your data sovereignty. The Egress Control toggle determines whether the app is permitted to send data to external networks. When disabled, all processing stays on your device. This is enforced by the EgressGuard security module.",
                tip = "For maximum privacy, keep egress disabled. The app works fully offline!",
            ),
        ),
    ),
    HelpSection(
        title = "Materials Library",
        icon = Icons.Filled.Star,
        items = listOf(
            HelpItem(
                title = "Exploring Materials",
                summary = "Browse engineering materials and their properties",
                description = "The Materials tab contains a library of common engineering materials. Each material entry shows key properties like density, yield strength, tensile strength, Young's modulus, and thermal conductivity. Use the search bar to find specific materials.",
                steps = listOf(
                    "Open the Materials tab",
                    "Scroll through the material list",
                    "Tap a material to see its full properties",
                    "Use the search bar to filter materials",
                ),
            ),
        ),
    ),
    HelpSection(
        title = "Security & Governance",
        icon = Icons.Filled.Security,
        items = listOf(
            HelpItem(
                title = "HMAC Audit Chain",
                summary = "Cryptographic integrity for your data",
                description = "ZylForge uses HMAC-SHA256 to maintain a tamper-evident audit chain. Every significant action (modelling operation, progress update, etc.) is recorded with a cryptographic signature. This ensures data integrity and provides a verifiable history.",
                tip = "You can view the audit chain demo in Settings > Governance.",
            ),
            HelpItem(
                title = "Institution Governance",
                summary = "Workshop management and role-based access",
                description = "The Governance screen (accessible from Settings) demonstrates ZylForge's institution management capabilities. This includes role-based access control (RBAC) for workshops, audit trails, and governance policies. This feature is designed for educational institutions and engineering organizations.",
            ),
        ),
    ),
    HelpSection(
        title = "Tips & Troubleshooting",
        icon = Icons.Filled.Lightbulb,
        items = listOf(
            HelpItem(
                title = "3D Viewport Shows White",
                summary = "Fixing a blank 3D viewport",
                description = "If the 3D viewport appears white:\n• Check that WebGL is available on your device\n• Try rotating or zooming — the camera might be looking away from the object\n• Reload the lesson or modelling screen\n• Check Logcat for 'ThreeViewport' tags for diagnostic info",
                tip = "Some older devices may not support WebGL. The app logs WebGL availability on page load.",
            ),
            HelpItem(
                title = "Progress Not Saving",
                summary = "Why your progress might not persist",
                description = "Progress is stored locally using Android DataStore. It persists between app sessions but is cleared when you uninstall the app. If progress seems lost:\n• Check that you completed all sections in a lesson\n• Progress only saves when you reach the end of a lesson\n• My Progress shows real-time completion status",
            ),
            HelpItem(
                title = "App Performance",
                summary = "Tips for smooth performance",
                description = "For the best experience:\n• Close other apps to free up memory\n• The 3D viewport uses WebView — it may be slower on older devices\n• Lessons with many quiz questions may take a moment to load\n• The app is optimized for Android 8.0 (API 26) and above",
            ),
            HelpItem(
                title = "Resetting the Tutorial",
                summary = "Start the onboarding tutorial over",
                description = "If you want to see the tutorial again:\n• Go to Settings\n• Find the Tutorial section\n• Tap 'Reset Tutorial'\n• The tutorial will appear on next app launch",
            ),
        ),
    ),
)

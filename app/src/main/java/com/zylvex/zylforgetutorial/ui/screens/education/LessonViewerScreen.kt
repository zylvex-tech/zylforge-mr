package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.Assignment
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.domain.education.*
import com.zylvex.zylforgetutorial.ui.theme.*

/**
 * Lesson viewer: displays lesson sections with objectives, content, demonstrations,
 * exercises, and knowledge checks.
 */
@Composable
fun LessonViewerScreen(
    lesson: Lesson,
    onBack: () -> Unit,
    onNavigateToDemo: (String) -> Unit,
    onComplete: () -> Unit,
    onSectionProgress: (sectionIndex: Int, completedSections: Set<Int>) -> Unit = { _, _ -> },
) {
    var currentSectionIndex by rememberSaveable { mutableIntStateOf(0) }
    val sections = lesson.sections
    val currentSection = sections.getOrNull(currentSectionIndex)
    val completedSections = rememberSaveable { mutableStateOf(setOf<Int>()) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ZfZinc950),
    ) {
        Column(modifier = Modifier.fillMaxSize()) {
            // Top bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal)
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = lesson.title,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = ZfZinc200,
                    )
                    Text(
                        text = "Section ${currentSectionIndex + 1} of ${sections.size}",
                        style = MaterialTheme.typography.labelSmall,
                        color = ZfZinc700,
                    )
                }
                // Section progress dots
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    sections.forEachIndexed { i, _ ->
                        Box(
                            modifier = Modifier
                                .size(if (i == currentSectionIndex) 8.dp else 5.dp)
                                .background(
                                    if (i == currentSectionIndex) ZfTeal else ZfZinc700,
                                    shape = RoundedCornerShape(4.dp),
                                ),
                        )
                    }
                }
            }

            // Section content
            Box(modifier = Modifier.weight(1f).verticalScroll(rememberScrollState())) {
                when (currentSection) {
                    is Section.Text -> TextSectionContent(currentSection)
                    is Section.Reference -> ReferenceSectionContent(currentSection)
                    is Section.Demonstration -> DemonstrationSectionContent(currentSection, onNavigateToDemo)
                    is Section.Exercise -> ExerciseSectionContent(currentSection)
                    is Section.Quiz -> QuizSectionContent(currentSection)
                    null -> {}
                }
            }

            // Bottom navigation
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                OutlinedButton(
                    onClick = { if (currentSectionIndex > 0) currentSectionIndex-- },
                    enabled = currentSectionIndex > 0,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = ZfTeal),
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Previous")
                }

                if (currentSectionIndex < sections.size - 1) {
                    Button(
                        onClick = {
                            val newCompleted = completedSections.value + currentSectionIndex
                            completedSections.value = newCompleted
                            onSectionProgress(currentSectionIndex + 1, newCompleted)
                            currentSectionIndex++
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = ZfTeal, contentColor = ZfZinc950),
                    ) {
                        Text("Next")
                        Spacer(Modifier.width(4.dp))
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, null, modifier = Modifier.size(16.dp))
                    }
                } else {
                    Button(
                        onClick = {
                            val newCompleted = completedSections.value + currentSectionIndex
                            completedSections.value = newCompleted
                            onSectionProgress(currentSectionIndex, newCompleted)
                            onComplete()
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = ZfTeal, contentColor = ZfZinc950),
                    ) {
                        Icon(Icons.Filled.CheckCircle, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Complete Lesson")
                    }
                }
            }
        }
    }
}

@Composable
private fun TextSectionContent(section: Section.Text) {
    Column(modifier = Modifier.padding(16.dp)) {
        Text(
            text = section.title,
            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
            color = ZfZinc200,
        )
        Spacer(Modifier.height(12.dp))
        // Render markdown-like content as styled text
        section.content.lines().forEach { line ->
            when {
                line.startsWith("# ") -> {
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = line.removePrefix("# "),
                        style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                        color = ZfZinc200,
                    )
                }
                line.startsWith("## ") -> {
                    Spacer(Modifier.height(12.dp))
                    Text(
                        text = line.removePrefix("## "),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = ZfZinc200,
                    )
                }
                line.startsWith("### ") -> {
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = line.removePrefix("### "),
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                        color = ZfZinc200,
                    )
                }
                line.startsWith("- **") -> {
                    val parts = line.removePrefix("- ").split("**:", limit = 2)
                    if (parts.size == 2) {
                        Row(modifier = Modifier.padding(vertical = 2.dp)) {
                            Text("• ", color = ZfTeal, style = MaterialTheme.typography.bodyMedium)
                            Text(
                                text = parts[0].removeSurrounding("**"),
                                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                                color = ZfZinc200,
                            )
                            Text(
                                text = ": ${parts[1]}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = ZfZinc400,
                            )
                        }
                    } else {
                        Text("• ${line.removePrefix("- ")}", color = ZfZinc400, style = MaterialTheme.typography.bodyMedium)
                    }
                }
                line.startsWith("- ") -> {
                    Text(
                        text = "• ${line.removePrefix("- ")}",
                        color = ZfZinc400,
                        style = MaterialTheme.typography.bodyMedium,
                        modifier = Modifier.padding(vertical = 1.dp),
                    )
                }
                line.startsWith("| ") -> {
                    // Table row - render as monospace
                    Text(
                        text = line,
                        color = ZfZinc400,
                        style = MaterialTheme.typography.bodySmall.copy(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace),
                    )
                }
                line.startsWith("> ") -> {
                    // Blockquote
                    Card(
                        modifier = Modifier.padding(vertical = 4.dp),
                        colors = CardDefaults.cardColors(containerColor = ZfZinc900),
                    ) {
                        Text(
                            text = line.removePrefix("> "),
                            color = ZfZinc200,
                            style = MaterialTheme.typography.bodyMedium,
                            modifier = Modifier.padding(12.dp),
                        )
                    }
                }
                line.isBlank() -> Spacer(Modifier.height(8.dp))
                else -> Text(
                    text = line,
                    color = ZfZinc400,
                    style = MaterialTheme.typography.bodyMedium,
                    modifier = Modifier.padding(vertical = 2.dp),
                )
            }
        }
    }
}

@Composable
private fun ReferenceSectionContent(section: Section.Reference) {
    Column(modifier = Modifier.padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.AutoMirrored.Filled.MenuBook, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                text = section.title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
        }
        section.referenceSource?.let { source ->
            Text(
                text = "Source: $source",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700,
            )
        }
        Spacer(Modifier.height(8.dp))
        TextSectionContent(Section.Text(section.id, section.title, section.content))
    }
}

@Composable
private fun DemonstrationSectionContent(section: Section.Demonstration, onNavigateToDemo: (String) -> Unit) {
    Column(modifier = Modifier.padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.ViewInAr, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                text = section.title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
        }
        Spacer(Modifier.height(8.dp))
        Text(text = section.description, color = ZfZinc400, style = MaterialTheme.typography.bodyMedium)
        Spacer(Modifier.height(8.dp))

        // Classification badge
        Card(
            colors = CardDefaults.cardColors(
                containerColor = if (section.classification == ContentClassification.THREE_JS_GEOMETRY_PREVIEW)
                    ZfTeal.copy(alpha = 0.1f) else ZfZinc800.copy(alpha = 0.6f)
            ),
        ) {
            Text(
                text = section.classification.name.replace("_", " "),
                color = ZfTeal,
                style = MaterialTheme.typography.labelMedium,
                modifier = Modifier.padding(8.dp),
            )
        }

        Spacer(Modifier.height(12.dp))
        Button(
            onClick = { onNavigateToDemo(section.operationName) },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal, contentColor = ZfZinc950),
        ) {
            Icon(Icons.Filled.ViewInAr, null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(8.dp))
            Text("Open 3D Viewport: ${section.operationName}")
        }
    }
}

@Composable
private fun ExerciseSectionContent(section: Section.Exercise) {
    Column(modifier = Modifier.padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.AutoMirrored.Filled.Assignment, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                text = section.title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
        }
        Spacer(Modifier.height(8.dp))
        Text(text = section.description, color = ZfZinc400, style = MaterialTheme.typography.bodyMedium)
        Spacer(Modifier.height(12.dp))

        Text(
            text = "Instructions:",
            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
            color = ZfZinc200,
        )
        section.instructions.forEachIndexed { index, instruction ->
            Row(modifier = Modifier.padding(vertical = 4.dp)) {
                Text(
                    text = "${index + 1}. ",
                    color = ZfTeal,
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                )
                Text(text = instruction, color = ZfZinc400, style = MaterialTheme.typography.bodyMedium)
            }
        }

        if (section.validationCriteria.isNotEmpty()) {
            Spacer(Modifier.height(12.dp))
            Text(
                text = "Success Criteria:",
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            section.validationCriteria.forEach { criteria ->
                Row(modifier = Modifier.padding(vertical = 2.dp)) {
                    Icon(Icons.Filled.CheckCircle, null, tint = ZfTeal, modifier = Modifier.size(14.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(text = criteria, color = ZfZinc400, style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Composable
private fun QuizSectionContent(section: Section.Quiz) {
    var answers by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var showResults by remember { mutableStateOf(false) }

    Column(modifier = Modifier.padding(16.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Quiz, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                text = section.title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
        }
        Spacer(Modifier.height(16.dp))

        section.questions.forEach { question ->
            QuestionCard(
                question = question,
                selectedAnswer = answers[question.id],
                showResult = showResults,
                onAnswer = { answers = answers + (question.id to it) },
            )
            Spacer(Modifier.height(12.dp))
        }

        if (!showResults && answers.size == section.questions.size) {
            Button(
                onClick = { showResults = true },
                colors = ButtonDefaults.buttonColors(containerColor = ZfTeal, contentColor = ZfZinc950),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Check Answers")
            }
        }

        if (showResults) {
            val correct = section.questions.count { answers[it.id] == it.correctAnswer }
            val total = section.questions.size
            Card(
                colors = CardDefaults.cardColors(
                    containerColor = if (correct == total) ZfTeal.copy(alpha = 0.1f) else ZfZinc800
                ),
            ) {
                Text(
                    text = if (correct == total) "All correct! ($correct/$total)" else "$correct of $total correct",
                    color = if (correct == total) ZfTeal else ZfZinc400,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    modifier = Modifier.padding(16.dp),
                )
            }
        }
    }
}

@Composable
private fun QuestionCard(
    question: Question,
    selectedAnswer: String?,
    showResult: Boolean,
    onAnswer: (String) -> Unit,
) {
    Card(colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f))) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = question.text, color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(8.dp))

            when (question.type) {
                QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE -> {
                    question.options?.forEach { option ->
                        val isSelected = selectedAnswer == option.id
                        val isCorrect = showResult && option.id == question.correctAnswer
                        val isWrong = showResult && isSelected && option.id != question.correctAnswer

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp)
                                .background(
                                    when {
                                        isCorrect -> ZfTeal.copy(alpha = 0.1f)
                                        isWrong -> MaterialTheme.colorScheme.error.copy(alpha = 0.1f)
                                        isSelected -> ZfZinc700
                                        else -> ZfZinc900
                                    },
                                    shape = RoundedCornerShape(8.dp),
                                )
                                .padding(12.dp)
                                .then(
                                    if (!showResult) Modifier.run { clickable { onAnswer(option.id) } }
                                    else Modifier
                                ),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            RadioButton(
                                selected = isSelected,
                                onClick = if (!showResult) ({ onAnswer(option.id) }) else (null),
                                colors = RadioButtonDefaults.colors(selectedColor = ZfTeal),
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(text = option.text, color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                        }
                    }
                }
                QuestionType.NUMERIC -> {
                    OutlinedTextField(
                        value = selectedAnswer ?: "",
                        onValueChange = { if (!showResult) onAnswer(it) },
                        label = { Text("Your answer") },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        enabled = !showResult,
                    )
                }
            }

            if (showResult && selectedAnswer != question.correctAnswer) {
                Spacer(Modifier.height(8.dp))
                Text(
                    text = question.explanation,
                    color = ZfZinc200,
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}

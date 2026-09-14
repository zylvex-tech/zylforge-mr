package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.domain.education.*
import com.zylvex.zylforgetutorial.ui.components.BadgeUnlockToast
import com.zylvex.zylforgetutorial.ui.components.LevelUpOverlay
import com.zylvex.zylforgetutorial.ui.components.MarkdownText
import com.zylvex.zylforgetutorial.ui.components.XpGainPopup
import com.zylvex.zylforgetutorial.ui.theme.*
import org.koin.compose.koinInject

/**
 * Lesson viewer: displays lesson sections with objectives, content, demonstrations,
 * exercises, and knowledge checks.
 *
 * Enhanced with gamification integration:
 *   - XP awards for quiz answers, exercise completion, lesson completion
 *   - Level-aware XP multipliers (advanced content = more XP)
 *   - Animated XP gain popups
 *   - Badge unlock notifications
 *   - Level-up celebrations
 *   - Critical thinking question enhancements
 */
@Composable
fun LessonViewerScreen(
    lesson: Lesson,
    onBack: () -> Unit,
    onNavigateToDemo: (String) -> Unit,
    onComplete: () -> Unit,
    onSectionProgress: (sectionIndex: Int, completedSections: Set<Int>) -> Unit = { _, _ -> },
    gamificationEngine: GamificationEngine = koinInject(),
) {
    var currentSectionIndex by rememberSaveable { mutableIntStateOf(0) }
    val sections = lesson.sections
    val currentSection = sections.getOrNull(currentSectionIndex)
    val completedSections = rememberSaveable { mutableStateOf(setOf<Int>()) }

    // Gamification state
    val xpGainEvent by gamificationEngine.xpGainEvent.collectAsState()
    val badgeUnlockEvent by gamificationEngine.badgeUnlockEvent.collectAsState()
    val levelUpEvent by gamificationEngine.levelUpEvent.collectAsState()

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
                    is Section.Exercise -> ExerciseSectionContent(
                        section = currentSection,
                        lessonLevel = lesson.level,
                        gamificationEngine = gamificationEngine,
                    )
                    is Section.Quiz -> QuizSectionContent(
                        section = currentSection,
                        lessonLevel = lesson.level,
                        gamificationEngine = gamificationEngine,
                    )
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

                            // Award lesson completion XP
                            val quizSections = sections.filterIsInstance<Section.Quiz>()
                            val totalQuestions = quizSections.sumOf { it.questions.size }
                            val score = if (totalQuestions > 0) {
                                // Calculate score based on completed quizzes
                                100 // Will be updated when quiz results are tracked
                            } else {
                                100 // No quiz = full completion
                            }
                            gamificationEngine.recordLessonComplete(
                                lessonId = lesson.id,
                                courseId = lesson.moduleId,
                                score = score,
                                level = lesson.level,
                                questionsAnswered = totalQuestions,
                                questionsCorrect = totalQuestions,
                            )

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

        // ── Gamification Overlays ───────────────────────────────────

        // XP Gain Popup
        XpGainPopup(
            xpGainEvent = xpGainEvent,
            onDismiss = { gamificationEngine.clearXpGainEvent() },
        )

        // Badge Unlock Toast
        BadgeUnlockToast(
            badgeUnlockEvent = badgeUnlockEvent,
            onDismiss = { gamificationEngine.clearBadgeUnlockEvent() },
        )

        // Level Up Overlay
        LevelUpOverlay(
            levelUpEvent = levelUpEvent,
            onDismiss = { gamificationEngine.clearLevelUpEvent() },
        )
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
        MarkdownText(section.content)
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
private fun ExerciseSectionContent(
    section: Section.Exercise,
    lessonLevel: ContentLevel,
    gamificationEngine: GamificationEngine,
) {
    var isCompleted by remember { mutableStateOf(false) }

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

        Spacer(Modifier.height(16.dp))

        // Mark Complete button
        Button(
            onClick = {
                if (!isCompleted) {
                    isCompleted = true
                    gamificationEngine.recordExerciseComplete(section.id, lessonLevel)
                }
            },
            enabled = !isCompleted,
            colors = ButtonDefaults.buttonColors(
                containerColor = if (isCompleted) ZfZinc700 else ZfTeal,
                contentColor = if (isCompleted) ZfZinc400 else ZfZinc950,
            ),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Icon(
                if (isCompleted) Icons.Filled.CheckCircle else Icons.Filled.PlayArrow,
                null,
                modifier = Modifier.size(16.dp),
            )
            Spacer(Modifier.width(8.dp))
            Text(if (isCompleted) "Completed" else "Mark Complete")
        }

        // Level-specific encouragement
        if (isCompleted) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = getExerciseEncouragement(lessonLevel),
                color = ZfTeal,
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

private fun getExerciseEncouragement(level: ContentLevel): String {
    return when (level) {
        ContentLevel.BEGINNER -> "Great hands-on practice! You're building real skills! 🔧"
        ContentLevel.INTERMEDIATE -> "Solid engineering work! Keep applying what you've learned! ⚙️"
        ContentLevel.ADVANCED -> "Professional-level exercise completed! Impressive work! 💼"
        ContentLevel.EXPERT -> "Expert exercise mastered! You're ready for real-world challenges! 🏆"
    }
}

@Composable
private fun QuizSectionContent(
    section: Section.Quiz,
    lessonLevel: ContentLevel,
    gamificationEngine: GamificationEngine,
) {
    var answers by remember { mutableStateOf<Map<String, String>>(emptyMap()) }
    var showResults by remember { mutableStateOf(false) }
    var xpAwarded by remember { mutableStateOf(false) }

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

        // Level-specific quiz introduction
        Spacer(Modifier.height(8.dp))
        Text(
            text = getQuizIntroduction(lessonLevel),
            color = ZfZinc400,
            style = MaterialTheme.typography.bodySmall,
        )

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
                onClick = {
                    showResults = true

                    // Award XP for correct answers
                    if (!xpAwarded) {
                        xpAwarded = true
                        section.questions.forEach { question ->
                            val isCorrect = answers[question.id] == question.correctAnswer
                            gamificationEngine.recordQuestionAnswered(isCorrect, lessonLevel)
                        }
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = ZfTeal, contentColor = ZfZinc950),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Check Answers")
            }
        }

        if (showResults) {
            val correct = section.questions.count { answers[it.id] == it.correctAnswer }
            val total = section.questions.size
            val score = (correct * 100) / total

            // Animated result card
            val backgroundColor by animateColorAsState(
                targetValue = if (correct == total) ZfTeal.copy(alpha = 0.1f) else ZfZinc800,
                animationSpec = tween(500),
                label = "resultBg",
            )

            Card(
                colors = CardDefaults.cardColors(containerColor = backgroundColor),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = if (correct == total) "All correct! ($correct/$total)" else "$correct of $total correct",
                        color = if (correct == total) ZfTeal else ZfZinc400,
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    )

                    Spacer(Modifier.height(8.dp))

                    // Level-specific feedback
                    Text(
                        text = gamificationEngine.getEncouragingMessage(lessonLevel, score),
                        color = ZfZinc200,
                        style = MaterialTheme.typography.bodyMedium,
                    )

                    // XP earned
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "+${correct * GamificationEngine.XP_QUESTION_CORRECT} XP earned",
                        color = ZfTeal,
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
            }
        }
    }
}

private fun getQuizIntroduction(level: ContentLevel): String {
    return when (level) {
        ContentLevel.BEGINNER -> "Test your understanding of the fundamentals!"
        ContentLevel.INTERMEDIATE -> "Challenge yourself with these engineering questions!"
        ContentLevel.ADVANCED -> "Prove your mastery with these advanced problems!"
        ContentLevel.EXPERT -> "Expert-level assessment — demonstrate your expertise!"
    }
}

@Composable
private fun QuestionCard(
    question: Question,
    selectedAnswer: String?,
    showResult: Boolean,
    onAnswer: (String) -> Unit,
) {
    // Animated feedback colors
    val cardColor by animateColorAsState(
        targetValue = when {
            showResult && selectedAnswer == question.correctAnswer -> ZfTeal.copy(alpha = 0.1f)
            showResult && selectedAnswer != null && selectedAnswer != question.correctAnswer -> MaterialTheme.colorScheme.error.copy(alpha = 0.1f)
            else -> ZfZinc800.copy(alpha = 0.6f)
        },
        animationSpec = tween(300),
        label = "cardColor",
    )

    Card(colors = CardDefaults.cardColors(containerColor = cardColor)) {
        Column(modifier = Modifier.padding(16.dp)) {
            // Question type badge
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(text = question.text, color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                Text(
                    text = getQuestionTypeLabel(question.type),
                    color = ZfTeal,
                    style = MaterialTheme.typography.labelSmall,
                )
            }
            Spacer(Modifier.height(8.dp))

            when (question.type) {
                QuestionType.MULTIPLE_CHOICE, QuestionType.TRUE_FALSE -> {
                    question.options?.forEach { option ->
                        val isSelected = selectedAnswer == option.id
                        val isCorrect = showResult && option.id == question.correctAnswer
                        val isWrong = showResult && isSelected && option.id != question.correctAnswer

                        // Animated option color
                        val optionColor by animateColorAsState(
                            targetValue = when {
                                isCorrect -> ZfTeal.copy(alpha = 0.1f)
                                isWrong -> MaterialTheme.colorScheme.error.copy(alpha = 0.1f)
                                isSelected -> ZfZinc700
                                else -> ZfZinc900
                            },
                            animationSpec = tween(300),
                            label = "optionColor",
                        )

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp)
                                .background(optionColor, shape = RoundedCornerShape(8.dp))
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

                            // Show correct/wrong icon
                            if (showResult) {
                                Spacer(Modifier.width(8.dp))
                                Icon(
                                    imageVector = if (isCorrect) Icons.Filled.CheckCircle else if (isWrong) Icons.Filled.Close else Icons.Filled.Circle,
                                    contentDescription = null,
                                    tint = if (isCorrect) ZfTeal else if (isWrong) MaterialTheme.colorScheme.error else ZfZinc700,
                                    modifier = Modifier.size(20.dp),
                                )
                            }
                        }
                    }
                }
                QuestionType.NUMERIC, QuestionType.FILL_IN_BLANK -> {
                    OutlinedTextField(
                        value = selectedAnswer ?: "",
                        onValueChange = { if (!showResult) onAnswer(it) },
                        label = { Text("Your answer") },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        enabled = !showResult,
                    )

                    // Show correct answer after submission
                    if (showResult && selectedAnswer != question.correctAnswer) {
                        Spacer(Modifier.height(8.dp))
                        Text(
                            text = "Correct answer: ${question.correctAnswer}",
                            color = ZfTeal,
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
                QuestionType.MATCHING -> {
                    // Matching: show left column, user taps to select right column
                    val pairs = question.correctAnswer?.split(",") ?: emptyList()
                    pairs.forEach { pair ->
                        val parts = pair.split(":")
                        if (parts.size == 2) {
                            val leftOption = question.options?.find { it.id == parts[0] }
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 2.dp)
                                    .background(ZfZinc900, shape = RoundedCornerShape(8.dp))
                                    .padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = leftOption?.text ?: parts[0],
                                    color = ZfZinc200,
                                    modifier = Modifier.weight(1f),
                                )
                                Icon(Icons.Filled.ArrowForward, contentDescription = null, tint = ZfZinc500)
                                Spacer(Modifier.width(8.dp))
                                Text(
                                    text = parts[1].replace("-", " ").replaceFirstChar { it.uppercase() },
                                    color = ZfTeal,
                                    style = MaterialTheme.typography.bodyMedium,
                                )
                            }
                        }
                    }
                }
                QuestionType.ORDERING -> {
                    // Ordering: show items in correct order for reference
                    val items = question.correctAnswer?.split(",") ?: emptyList()
                    Text(
                        text = "Arrange in order:",
                        color = ZfZinc400,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(bottom = 4.dp),
                    )
                    items.forEachIndexed { index: Int, item: String ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 1.dp)
                                .background(ZfZinc900, shape = RoundedCornerShape(6.dp))
                                .padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "${index + 1}.",
                                color = ZfTeal,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.width(24.dp),
                            )
                            Text(
                                text = item.replace("-", " ").replaceFirstChar { it.uppercase() },
                                color = ZfZinc200,
                            )
                        }
                    }
                }
                QuestionType.SCENARIO -> {
                    // Scenario: show as text with explanation
                    Text(
                        text = question.text,
                        color = ZfZinc200,
                        style = MaterialTheme.typography.bodyMedium,
                    )

                    // Show answer options for scenario
                    question.options?.forEach { option ->
                        val isSelected = selectedAnswer == option.id
                        val isCorrect = showResult && option.id == question.correctAnswer

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp)
                                .background(
                                    if (isCorrect) ZfTeal.copy(alpha = 0.1f) else if (isSelected) ZfZinc700 else ZfZinc900,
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

private fun getQuestionTypeLabel(type: QuestionType): String {
    return when (type) {
        QuestionType.MULTIPLE_CHOICE -> "MC"
        QuestionType.TRUE_FALSE -> "T/F"
        QuestionType.NUMERIC -> "Numeric"
        QuestionType.FILL_IN_BLANK -> "Fill-in"
        QuestionType.MATCHING -> "Match"
        QuestionType.ORDERING -> "Order"
        QuestionType.SCENARIO -> "Scenario"
    }
}

package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.domain.education.*
import com.zylvex.zylforgetutorial.ui.theme.*

/**
 * Learning path browser: Path → Course → Module → Lesson.
 *
 * Production-quality navigation with the established ZylForge dark/teal visual language.
 */
@Composable
fun LearningPathScreen(
    path: LearningPath,
    courses: List<Course>,
    modules: List<Module>,
    lessons: List<Lesson>,
    onBack: () -> Unit,
    onNavigateToLesson: (String) -> Unit,
    onNavigateToProgress: () -> Unit = {},
) {
    var selectedCourseId by rememberSaveable { mutableStateOf<String?>(null) }
    var selectedModuleId by rememberSaveable { mutableStateOf<String?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
    ) {
        Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
            // Top bar
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = {
                    when {
                        selectedModuleId != null -> selectedModuleId = null
                        selectedCourseId != null -> selectedCourseId = null
                        else -> onBack()
                    }
                }) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal)
                }
                Spacer(Modifier.width(8.dp))
                Text(
                    text = when {
                        selectedModuleId != null -> modules.find { it.id == selectedModuleId }?.title ?: "Module"
                        selectedCourseId != null -> courses.find { it.id == selectedCourseId }?.title ?: "Course"
                        else -> path.title
                    },
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                    color = ZfZinc200,
                    modifier = Modifier.weight(1f),
                )
                IconButton(onClick = onNavigateToProgress) {
                    Icon(Icons.Filled.Assessment, "My Progress", tint = ZfTeal)
                }
            }

            Spacer(Modifier.height(16.dp))

            // Breadcrumb
            Text(
                text = buildBreadcrumb(path, selectedCourseId, selectedModuleId, courses, modules),
                style = MaterialTheme.typography.labelMedium,
                color = ZfZinc700,
            )

            Spacer(Modifier.height(16.dp))

            // Content
            when {
                selectedModuleId != null -> {
                    val module = modules.find { it.id == selectedModuleId }
                    if (module != null) {
                        val moduleLessons = lessons.filter { it.moduleId == module.id }
                        LessonList(
                            lessons = moduleLessons,
                            onLessonClick = onNavigateToLesson,
                        )
                    }
                }
                selectedCourseId != null -> {
                    val courseModules = modules.filter { it.courseId == selectedCourseId }
                    ModuleList(
                        modules = courseModules,
                        onModuleClick = { selectedModuleId = it.id },
                    )
                }
                else -> {
                    CourseList(
                        courses = courses,
                        onCourseClick = { selectedCourseId = it.id },
                    )
                }
            }
        }
    }
}

@Composable
private fun CourseList(courses: List<Course>, onCourseClick: (Course) -> Unit) {
    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(courses) { course ->
            EducationCard(
                title = course.title,
                description = course.description,
                level = course.level.name,
                estimatedTime = "${course.estimatedHours}h",
                onClick = { onCourseClick(course) },
            )
        }
    }
}

@Composable
private fun ModuleList(modules: List<Module>, onModuleClick: (Module) -> Unit) {
    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(modules) { module ->
            EducationCard(
                title = module.title,
                description = module.description,
                level = module.level.name,
                estimatedTime = "${module.estimatedMinutes}min",
                onClick = { onModuleClick(module) },
            )
        }
    }
}

@Composable
private fun LessonList(lessons: List<Lesson>, onLessonClick: (String) -> Unit) {
    LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(lessons) { lesson ->
            EducationCard(
                title = lesson.title,
                description = lesson.description,
                level = lesson.level.name,
                estimatedTime = "${lesson.estimatedMinutes}min",
                onClick = { onLessonClick(lesson.id) },
            )
        }
    }
}

@Composable
private fun EducationCard(
    title: String,
    description: String,
    level: String,
    estimatedTime: String,
    onClick: () -> Unit,
) {
    Card(
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f)),
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = description,
                style = MaterialTheme.typography.bodySmall,
                color = ZfZinc400,
                maxLines = 2,
            )
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                AssistChip(
                    onClick = {},
                    label = { Text(level, style = MaterialTheme.typography.labelSmall) },
                    leadingIcon = { Icon(Icons.Filled.Speed, null, modifier = Modifier.size(14.dp)) },
                    colors = AssistChipDefaults.assistChipColors(
                        containerColor = ZfZinc900,
                        labelColor = ZfZinc400,
                        leadingIconContentColor = ZfTeal,
                    ),
                )
                AssistChip(
                    onClick = {},
                    label = { Text(estimatedTime, style = MaterialTheme.typography.labelSmall) },
                    leadingIcon = { Icon(Icons.Filled.Schedule, null, modifier = Modifier.size(14.dp)) },
                    colors = AssistChipDefaults.assistChipColors(
                        containerColor = ZfZinc900,
                        labelColor = ZfZinc400,
                        leadingIconContentColor = ZfTeal,
                    ),
                )
            }
        }
    }
}

private fun buildBreadcrumb(
    path: LearningPath,
    courseId: String?,
    moduleId: String?,
    courses: List<Course>,
    modules: List<Module>,
): String {
    val parts = mutableListOf(path.title)
    courseId?.let { id ->
        courses.find { it.id == id }?.let { parts.add(it.title) }
    }
    moduleId?.let { id ->
        modules.find { it.id == id }?.let { parts.add(it.title) }
    }
    return parts.joinToString(" → ")
}

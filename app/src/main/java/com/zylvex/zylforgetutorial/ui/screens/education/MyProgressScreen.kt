package com.zylvex.zylforgetutorial.ui.screens.education

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.MenuBook
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.domain.education.*
import com.zylvex.zylforgetutorial.ui.theme.*

/**
 * My Progress screen: displays learner's progress through the learning path.
 *
 * Shows path, course, module, and lesson completion status.
 */
@Composable
fun MyProgressScreen(
    path: LearningPath,
    courses: List<Course>,
    modules: List<Module>,
    lessons: List<Lesson>,
    pathProgress: PathProgress?,
    onBack: () -> Unit,
    onNavigateToLesson: (String) -> Unit,
) {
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
                Text(
                    text = "My Progress",
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                    color = ZfZinc200,
                )
            }

            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                // Path overview card
                PathOverviewCard(path = path, pathProgress = pathProgress, totalCourses = courses.size)

                // Course progress
                courses.forEach { course ->
                    val courseProgress = pathProgress?.courseProgress?.get(course.id)
                    val courseModules = modules.filter { it.courseId == course.id }
                    CourseProgressCard(
                        course = course,
                        courseProgress = courseProgress,
                        modules = courseModules,
                        allLessons = lessons,
                        onNavigateToLesson = onNavigateToLesson,
                    )
                }
            }
        }
    }
}

@Composable
private fun PathOverviewCard(
    path: LearningPath,
    pathProgress: PathProgress?,
    totalCourses: Int,
) {
    val completedCourses = pathProgress?.courseProgress?.values?.count { it.isComplete } ?: 0
    val progressPercent = if (totalCourses > 0) (completedCourses * 100 / totalCourses) else 0

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = ZfZinc900),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Filled.School, null, tint = ZfTeal)
                Text(
                    text = path.title,
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                    color = ZfZinc200,
                )
            }
            Spacer(Modifier.height(8.dp))
            Text(
                text = "$completedCourses of $totalCourses courses completed",
                style = MaterialTheme.typography.bodyMedium,
                color = ZfZinc400,
            )
            Spacer(Modifier.height(8.dp))
            LinearProgressIndicator(
                progress = { progressPercent / 100f },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(RoundedCornerShape(4.dp)),
                color = ZfTeal,
                trackColor = ZfZinc800,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "$progressPercent%",
                style = MaterialTheme.typography.labelSmall,
                color = ZfTeal,
            )
            if (pathProgress?.isComplete == true) {
                Spacer(Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(Icons.Filled.CheckCircle, null, tint = ZfTeal, modifier = Modifier.size(16.dp))
                    Text("Path completed!", style = MaterialTheme.typography.labelMedium, color = ZfTeal)
                }
            }
        }
    }
}

@Composable
private fun CourseProgressCard(
    course: Course,
    courseProgress: CourseProgress?,
    modules: List<Module>,
    allLessons: List<Lesson>,
    onNavigateToLesson: (String) -> Unit,
) {
    val completedModules = courseProgress?.moduleProgress?.values?.count { it.isComplete } ?: 0
    val totalModules = modules.size
    val progressPercent = if (totalModules > 0) (completedModules * 100 / totalModules) else 0

    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = ZfZinc900),
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    if (courseProgress?.isComplete == true) Icons.Filled.CheckCircle
                    else Icons.AutoMirrored.Filled.MenuBook,
                    null,
                    tint = if (courseProgress?.isComplete == true) ZfTeal else ZfZinc400,
                )
                Text(
                    text = course.title,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.Bold),
                    color = ZfZinc200,
                )
            }
            Spacer(Modifier.height(8.dp))
            LinearProgressIndicator(
                progress = { progressPercent / 100f },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp)),
                color = ZfTeal,
                trackColor = ZfZinc800,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "$completedModules / $totalModules modules",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc400,
            )

            // Assessment score
            courseProgress?.bestAssessmentScore?.let { score ->
                Spacer(Modifier.height(8.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(
                        if (courseProgress.hasPassedAssessment) Icons.Filled.Grade else Icons.Filled.Quiz,
                        null,
                        tint = if (courseProgress.hasPassedAssessment) ZfTeal else ZfZinc400,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = "Best quiz score: $score%",
                        style = MaterialTheme.typography.labelMedium,
                        color = if (courseProgress.hasPassedAssessment) ZfTeal else ZfZinc400,
                    )
                }
            }

            // Module details
            if (modules.isNotEmpty()) {
                Spacer(Modifier.height(12.dp))
                modules.forEach { module ->
                    val moduleProgress = courseProgress?.moduleProgress?.get(module.id)
                    val moduleLessons = allLessons.filter { it.moduleId == module.id }
                    ModuleProgressRow(
                        module = module,
                        moduleProgress = moduleProgress,
                        lessons = moduleLessons,
                        onNavigateToLesson = onNavigateToLesson,
                    )
                }
            }
        }
    }
}

@Composable
private fun ModuleProgressRow(
    module: Module,
    moduleProgress: ModuleProgress?,
    lessons: List<Lesson>,
    onNavigateToLesson: (String) -> Unit,
) {
    val completedLessons = moduleProgress?.lessonProgress?.values?.count { it.isComplete } ?: 0
    val totalLessons = lessons.size

    Column(modifier = Modifier.padding(vertical = 4.dp)) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Icon(
                if (moduleProgress?.isComplete == true) Icons.Filled.CheckCircle else Icons.Filled.Circle,
                null,
                tint = if (moduleProgress?.isComplete == true) ZfTeal else ZfZinc700,
                modifier = Modifier.size(12.dp),
            )
            Text(
                text = module.title,
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                color = ZfZinc400,
            )
            Text(
                text = "$completedLessons/$totalLessons",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700,
            )
        }

        // Individual lesson status
        lessons.forEach { lesson ->
            val lessonProgress = moduleProgress?.lessonProgress?.get(lesson.id)
            Row(
                modifier = Modifier
                    .padding(start = 20.dp, top = 2.dp)
                    .fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    if (lessonProgress?.isComplete == true) Icons.Filled.CheckCircle else Icons.Filled.PlayCircle,
                    null,
                    tint = if (lessonProgress?.isComplete == true) ZfTeal else ZfZinc700,
                    modifier = Modifier.size(14.dp),
                )
                Text(
                    text = lesson.title,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (lessonProgress?.isComplete == true) ZfZinc400 else ZfZinc700,
                    modifier = Modifier.weight(1f),
                )
                if (lessonProgress != null && !lessonProgress.isComplete) {
                    Text(
                        text = "${lessonProgress.sectionsCompleted.size}/${lesson.sections.size}",
                        style = MaterialTheme.typography.labelSmall,
                        color = ZfZinc700,
                    )
                }
            }
        }
    }
}

package com.zylvex.zylforgetutorial.domain.education

/**
 * Learner progress tracking domain model.
 *
 * Tracks progress through the learning hierarchy:
 * Path → Course → Module → Lesson → Section → Question
 *
 * All timestamps are Unix millis. All data classes are platform-independent.
 */

// ── Lesson-level progress ──────────────────────────────────────────────

/** Tracks a learner's progress through a single lesson. */
data class LessonProgress(
    val lessonId: String,
    val sectionIndex: Int = 0, // Current section (0-based)
    val sectionsCompleted: Set<Int> = emptySet(), // Indices of completed sections
    val startedAt: Long = System.currentTimeMillis(),
    val lastAccessedAt: Long = startedAt,
    val completedAt: Long? = null,
) {
    val isComplete: Boolean get() = completedAt != null
    val completionPercent: Int get() = if (isComplete) 100 else if (sectionsCompleted.isEmpty()) 0 else 0 // computed externally with total section count
}

// ── Assessment attempts ────────────────────────────────────────────────

/** Records a single attempt at an assessment (quiz or practical). */
data class AssessmentAttempt(
    val assessmentId: String,
    val attemptNumber: Int = 1,
    val startedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
    val answers: Map<String, String> = emptyMap(), // questionId → answer
    val score: Int? = null, // 0-100
    val passed: Boolean? = null,
    val questionResults: Map<String, Boolean> = emptyMap(), // questionId → correct?
) {
    val isComplete: Boolean get() = completedAt != null
}

// ── Course-level progress ──────────────────────────────────────────────

/** Aggregates progress across all modules in a course. */
data class CourseProgress(
    val courseId: String,
    val moduleProgress: Map<String, ModuleProgress> = emptyMap(),
    val assessmentAttempts: List<AssessmentAttempt> = emptyList(),
    val startedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
) {
    val isComplete: Boolean get() = completedAt != null
    val bestAssessmentScore: Int? get() = assessmentAttempts.mapNotNull { it.score }.maxOrNull()
    val hasPassedAssessment: Boolean get() = assessmentAttempts.any { it.passed == true }
}

/** Aggregates progress across all lessons in a module. */
data class ModuleProgress(
    val moduleId: String,
    val lessonProgress: Map<String, LessonProgress> = emptyMap(),
    val startedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
) {
    val isComplete: Boolean get() = completedAt != null
}

// ── Path-level progress ────────────────────────────────────────────────

/** Top-level progress through an entire learning path. */
data class PathProgress(
    val pathId: String,
    val courseProgress: Map<String, CourseProgress> = emptyMap(),
    val startedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
) {
    val isComplete: Boolean get() = completedAt != null
}

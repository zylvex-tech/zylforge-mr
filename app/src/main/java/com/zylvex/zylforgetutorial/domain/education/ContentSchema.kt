package com.zylvex.zylforgetutorial.domain.education

/**
 * ZylForge Education Content Schema v1.
 *
 * Defines the complete hierarchy: LearningPath → Course → Module → Lesson → Section.
 * All content is versioned and classified.
 *
 * This is the DOMAIN model — platform-independent, no Android dependencies.
 */

// ── Schema metadata ─────────────────────────────────────────────────────

const val CONTENT_SCHEMA_VERSION = 1

/** Classification of content fidelity. */
enum class ContentClassification {
    /** Real Three.js geometry construction on mobile (NOT authoritative engineering geometry). */
    THREE_JS_GEOMETRY_PREVIEW,
    /** Conceptual/simplified visual demonstration (not engineering geometry). */
    EDUCATIONAL_VISUALIZATION,
    /** Reference data: lookup tables, material properties, standards. */
    REFERENCE_DATA,
    /** Theory, history, methodology — text and diagrams only. */
    CONCEPTUAL,
}

/** Review status for content quality control. */
enum class ReviewStatus {
    DRAFT,
    IN_REVIEW,
    APPROVED,
    PUBLISHED,
}

/** Content level within the learning hierarchy. */
enum class ContentLevel {
    BEGINNER,
    INTERMEDIATE,
    ADVANCED,
    EXPERT,
}

// ── Learning Path ───────────────────────────────────────────────────────

data class LearningPath(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val contentVersion: String,
    val title: String,
    val description: String,
    val domain: String,
    val level: ContentLevel,
    val estimatedHours: Int,
    val prerequisites: List<String> = emptyList(),
    val learningObjectives: List<String>,
    val courses: List<String>, // Ordered course IDs
    val requiredTier: String = "FREE",
    val classification: ContentClassification = ContentClassification.CONCEPTUAL,
    val reviewStatus: ReviewStatus = ReviewStatus.DRAFT,
    val localizationKey: String? = null,
    val author: String? = null,
    val reviewer: String? = null,
)

// ── Course ──────────────────────────────────────────────────────────────

data class Course(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val contentVersion: String,
    val pathId: String,
    val title: String,
    val description: String,
    val domain: String,
    val level: ContentLevel,
    val estimatedHours: Int,
    val prerequisites: List<String> = emptyList(),
    val learningObjectives: List<String>,
    val modules: List<String>, // Ordered module IDs
    val requiredTier: String = "FREE",
    val classification: ContentClassification = ContentClassification.CONCEPTUAL,
    val reviewStatus: ReviewStatus = ReviewStatus.DRAFT,
    val localizationKey: String? = null,
    val author: String? = null,
    val reviewer: String? = null,
)

// ── Module ──────────────────────────────────────────────────────────────

data class Module(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val contentVersion: String,
    val courseId: String,
    val title: String,
    val description: String,
    val domain: String,
    val level: ContentLevel,
    val estimatedMinutes: Int,
    val prerequisites: List<String> = emptyList(),
    val learningObjectives: List<String>,
    val lessons: List<String>, // Ordered lesson IDs
    val skillFocus: List<String> = emptyList(),
    val requiredTier: String = "FREE",
    val classification: ContentClassification = ContentClassification.CONCEPTUAL,
    val reviewStatus: ReviewStatus = ReviewStatus.DRAFT,
    val localizationKey: String? = null,
    val author: String? = null,
    val reviewer: String? = null,
)

// ── Lesson ──────────────────────────────────────────────────────────────

data class Lesson(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val contentVersion: String,
    val moduleId: String,
    val title: String,
    val description: String,
    val domain: String,
    val level: ContentLevel,
    val estimatedMinutes: Int,
    val prerequisites: List<String> = emptyList(),
    val learningObjectives: List<String>,
    val sections: List<Section>,
    val classification: ContentClassification = ContentClassification.CONCEPTUAL,
    val requiredCapabilities: List<String> = emptyList(),
    val reviewStatus: ReviewStatus = ReviewStatus.DRAFT,
    val localizationKey: String? = null,
    val author: String? = null,
    val reviewer: String? = null,
)

// ── Section ─────────────────────────────────────────────────────────────

/** A section within a lesson. Supports multiple content types. */
sealed class Section {
    abstract val id: String
    abstract val title: String

    /** Narrative instructional content (text). */
    data class Text(
        override val id: String,
        override val title: String,
        val content: String, // Markdown
    ) : Section()

    /** Engineering reference block (data table, formula, standard). */
    data class Reference(
        override val id: String,
        override val title: String,
        val content: String, // Markdown with tables
        val referenceSource: String? = null, // e.g., "ISO 10303", "ASM Handbook"
    ) : Section()

    /** Interactive 3D demonstration using the viewport. */
    data class Demonstration(
        override val id: String,
        override val title: String,
        val description: String,
        val operationName: String, // e.g., "Extrude", "Box"
        val classification: ContentClassification,
        val parameters: Map<String, Any> = emptyMap(), // Operation parameters
    ) : Section()

    /** Guided exercise the learner must complete. */
    data class Exercise(
        override val id: String,
        override val title: String,
        val description: String,
        val instructions: List<String>, // Step-by-step instructions
        val operationName: String? = null, // If uses 3D viewport
        val classification: ContentClassification? = null,
        val validationCriteria: List<String> = emptyList(),
    ) : Section()

    /** Knowledge check question. */
    data class Quiz(
        override val id: String,
        override val title: String,
        val questions: List<Question>,
    ) : Section()
}

// ── Question ────────────────────────────────────────────────────────────

data class Question(
    val id: String,
    val text: String,
    val type: QuestionType,
    val options: List<QuestionOption>? = null, // For MULTIPLE_CHOICE
    val correctAnswer: String, // For MULTIPLE_CHOICE: option ID; for NUMERIC: value; for TEXT: expected
    val tolerance: Double? = null, // For NUMERIC: acceptable range
    val unit: String? = null, // For NUMERIC: expected unit (e.g., "mm", "°")
    val explanation: String, // Shown after answering
    val points: Int = 1,
)

enum class QuestionType {
    MULTIPLE_CHOICE,
    NUMERIC,
    TRUE_FALSE,
    FILL_IN_BLANK,
    MATCHING,
    SCENARIO,
    ORDERING,
}

data class QuestionOption(
    val id: String,
    val text: String,
)

// ── Assessment ──────────────────────────────────────────────────────────

data class Assessment(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val contentVersion: String,
    val courseId: String,
    val title: String,
    val description: String,
    val type: AssessmentType,
    val passThreshold: Int, // 0-100
    val questions: List<Question>? = null, // For QUIZ type
    val practicalBrief: String? = null, // For PRACTICAL type
    val gradingMethod: GradingMethod = GradingMethod.AUTOMATIC,
    val reviewStatus: ReviewStatus = ReviewStatus.DRAFT,
)

enum class AssessmentType {
    QUIZ,
    PRACTICAL,
    PORTFOLIO,
}

enum class GradingMethod {
    AUTOMATIC,
    PEER,
    INSTRUCTOR,
}

// ── Competency ──────────────────────────────────────────────────────────

data class Competency(
    val id: String,
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val title: String,
    val description: String,
    val domain: String,
    val level: CompetencyLevel,
    val evidenceRequired: Int = 1,
)

enum class CompetencyLevel {
    FOUNDATIONAL,
    APPLIED,
    ADVANCED,
    EXPERT,
}

// ── Content Package ─────────────────────────────────────────────────────

/**
 * A complete content package for offline bundling.
 * Contains all entities for a learning path.
 */
data class ContentPackage(
    val schemaVersion: Int = CONTENT_SCHEMA_VERSION,
    val packageVersion: String,
    val path: LearningPath,
    val courses: List<Course>,
    val modules: List<Module>,
    val lessons: List<Lesson>,
    val assessments: List<Assessment>,
    val competencies: List<Competency>,
)

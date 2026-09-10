package com.zylvex.zylforgetutorial.data.education

import android.content.Context
import com.zylvex.zylforgetutorial.domain.education.*
import org.json.JSONArray
import org.json.JSONObject

/**
 * Loads content packages from bundled assets.
 *
 * Content is stored as JSON in assets/education/.
 * Deterministic loading with useful error reporting.
 */
class ContentLoader(private val context: Context) {

    companion object {
        private const val CONTENT_DIR = "education"
        private const val PATH_FILE = "path.json"
        private const val COURSES_FILE = "courses.json"
        private const val MODULES_FILE = "modules.json"
        private const val LESSONS_DIR = "lessons"
        private const val ASSESSMENTS_FILE = "assessments.json"
        private const val COMPETENCIES_FILE = "competencies.json"
    }

    /**
     * Load the bundled content package from assets.
     * Throws on parse errors with descriptive messages.
     */
    fun loadBundledPackage(): ContentPackage {
        val path = loadPath()
        val courses = loadCourses()
        val modules = loadModules()
        val lessons = loadLessons()
        val assessments = loadAssessments()
        val competencies = loadCompetencies()

        return ContentPackage(
            schemaVersion = CONTENT_SCHEMA_VERSION,
            packageVersion = "1.0.0",
            path = path,
            courses = courses,
            modules = modules,
            lessons = lessons,
            assessments = assessments,
            competencies = competencies,
        )
    }

    private fun loadJsonAsset(fileName: String): String {
        val path = "$CONTENT_DIR/$fileName"
        return context.assets.open(path).bufferedReader().use { it.readText() }
    }

    private fun loadPath(): LearningPath {
        val json = JSONObject(loadJsonAsset(PATH_FILE))
        return ContentParsing.parseLearningPath(json)
    }

    private fun loadCourses(): List<Course> {
        val json = JSONArray(loadJsonAsset(COURSES_FILE))
        return (0 until json.length()).map { ContentParsing.parseCourse(json.getJSONObject(it)) }
    }

    private fun loadModules(): List<Module> {
        val json = JSONArray(loadJsonAsset(MODULES_FILE))
        return (0 until json.length()).map { ContentParsing.parseModule(json.getJSONObject(it)) }
    }

    private fun loadLessons(): List<Lesson> {
        val lessons = mutableListOf<Lesson>()
        val lessonFiles = context.assets.list("$CONTENT_DIR/$LESSONS_DIR") ?: emptyArray()
        for (file in lessonFiles.filter { it.endsWith(".json") }.sorted()) {
            val json = JSONObject(context.assets.open("$CONTENT_DIR/$LESSONS_DIR/$file").bufferedReader().use { it.readText() })
            lessons.add(ContentParsing.parseLesson(json))
        }
        return lessons
    }

    private fun loadAssessments(): List<Assessment> {
        return try {
            val json = JSONArray(loadJsonAsset(ASSESSMENTS_FILE))
            (0 until json.length()).map { ContentParsing.parseAssessment(json.getJSONObject(it)) }
        } catch (e: Exception) {
            android.util.Log.w("ContentLoader", "Failed to load assessments (optional)", e)
            emptyList() // Assessments are optional
        }
    }

    private fun loadCompetencies(): List<Competency> {
        return try {
            val json = JSONArray(loadJsonAsset(COMPETENCIES_FILE))
            (0 until json.length()).map { ContentParsing.parseCompetency(json.getJSONObject(it)) }
        } catch (e: Exception) {
            android.util.Log.w("ContentLoader", "Failed to load competencies (optional)", e)
            emptyList() // Competencies are optional
        }
    }
}

/**
 * Pure parsing functions — no Android dependencies, fully unit-testable.
 */
object ContentParsing {

    fun parseLearningPath(json: JSONObject) = LearningPath(
        id = json.getString("id"),
        contentVersion = json.optString("contentVersion", "1.0.0"),
        title = json.getString("title"),
        description = json.getString("description"),
        domain = json.getString("domain"),
        level = ContentLevel.valueOf(json.getString("level")),
        estimatedHours = json.getInt("estimatedHours"),
        prerequisites = json.optStringList("prerequisites"),
        learningObjectives = json.optStringList("learningObjectives"),
        courses = json.optStringList("courses"),
        requiredTier = json.optString("requiredTier", "FREE"),
        classification = json.optEnum("classification", ContentClassification.CONCEPTUAL),
        reviewStatus = json.optEnum("reviewStatus", ReviewStatus.DRAFT),
        localizationKey = json.optNullableString("localizationKey"),
        author = json.optNullableString("author"),
        reviewer = json.optNullableString("reviewer"),
    )

    internal fun parseCourse(json: JSONObject) = Course(
        id = json.getString("id"),
        contentVersion = json.optString("contentVersion", "1.0.0"),
        pathId = json.getString("pathId"),
        title = json.getString("title"),
        description = json.getString("description"),
        domain = json.getString("domain"),
        level = ContentLevel.valueOf(json.getString("level")),
        estimatedHours = json.getInt("estimatedHours"),
        prerequisites = json.optStringList("prerequisites"),
        learningObjectives = json.optStringList("learningObjectives"),
        modules = json.optStringList("modules"),
        requiredTier = json.optString("requiredTier", "FREE"),
        classification = json.optEnum("classification", ContentClassification.CONCEPTUAL),
        reviewStatus = json.optEnum("reviewStatus", ReviewStatus.DRAFT),
        localizationKey = json.optNullableString("localizationKey"),
        author = json.optNullableString("author"),
        reviewer = json.optNullableString("reviewer"),
    )

    internal fun parseModule(json: JSONObject) = Module(
        id = json.getString("id"),
        contentVersion = json.optString("contentVersion", "1.0.0"),
        courseId = json.getString("courseId"),
        title = json.getString("title"),
        description = json.getString("description"),
        domain = json.getString("domain"),
        level = ContentLevel.valueOf(json.getString("level")),
        estimatedMinutes = json.getInt("estimatedMinutes"),
        prerequisites = json.optStringList("prerequisites"),
        learningObjectives = json.optStringList("learningObjectives"),
        lessons = json.optStringList("lessons"),
        skillFocus = json.optStringList("skillFocus"),
        requiredTier = json.optString("requiredTier", "FREE"),
        classification = json.optEnum("classification", ContentClassification.CONCEPTUAL),
        reviewStatus = json.optEnum("reviewStatus", ReviewStatus.DRAFT),
        localizationKey = json.optNullableString("localizationKey"),
        author = json.optNullableString("author"),
        reviewer = json.optNullableString("reviewer"),
    )

    internal fun parseLesson(json: JSONObject) = Lesson(
        id = json.getString("id"),
        contentVersion = json.optString("contentVersion", "1.0.0"),
        moduleId = json.getString("moduleId"),
        title = json.getString("title"),
        description = json.getString("description"),
        domain = json.getString("domain"),
        level = ContentLevel.valueOf(json.getString("level")),
        estimatedMinutes = json.getInt("estimatedMinutes"),
        prerequisites = json.optStringList("prerequisites"),
        learningObjectives = json.optStringList("learningObjectives"),
        sections = json.getJSONArray("sections").let { arr ->
            (0 until arr.length()).map { parseSection(arr.getJSONObject(it)) }
        },
        classification = json.optEnum("classification", ContentClassification.CONCEPTUAL),
        requiredCapabilities = json.optStringList("requiredCapabilities"),
        reviewStatus = json.optEnum("reviewStatus", ReviewStatus.DRAFT),
        localizationKey = json.optNullableString("localizationKey"),
        author = json.optNullableString("author"),
        reviewer = json.optNullableString("reviewer"),
    )

    internal fun parseSection(json: JSONObject): Section {
        val type = json.getString("type")
        val id = json.getString("id")
        val title = json.getString("title")

        return when (type) {
            "text" -> Section.Text(id, title, json.getString("content"))
            "reference" -> Section.Reference(id, title, json.getString("content"), json.optNullableString("referenceSource"))
            "demonstration" -> Section.Demonstration(
                id, title,
                json.getString("description"),
                json.getString("operationName"),
                json.optEnum("classification", ContentClassification.EDUCATIONAL_VISUALIZATION),
                emptyMap(), // parameters: future use
            )
            "exercise" -> Section.Exercise(
                id, title,
                json.getString("description"),
                json.optStringList("instructions"),
                json.optNullableString("operationName"),
                json.optEnum("classification", ContentClassification.EDUCATIONAL_VISUALIZATION),
                json.optStringList("validationCriteria"),
            )
            "quiz" -> Section.Quiz(id, title, json.getJSONArray("questions").let { arr ->
                (0 until arr.length()).map { parseQuestion(arr.getJSONObject(it)) }
            })
            else -> throw IllegalArgumentException("Unknown section type: $type")
        }
    }

    internal fun parseQuestion(json: JSONObject) = Question(
        id = json.getString("id"),
        text = json.getString("text"),
        type = QuestionType.valueOf(json.getString("type")),
        options = json.optJSONArray("options")?.let { arr ->
            (0 until arr.length()).map { i ->
                val opt = arr.getJSONObject(i)
                QuestionOption(opt.getString("id"), opt.getString("text"))
            }
        },
        correctAnswer = json.getString("correctAnswer"),
        tolerance = json.optNullableDouble("tolerance"),
        unit = json.optNullableString("unit"),
        explanation = json.getString("explanation"),
        points = json.optInt("points", 1),
    )

    internal fun parseAssessment(json: JSONObject) = Assessment(
        id = json.getString("id"),
        contentVersion = json.optString("contentVersion", "1.0.0"),
        courseId = json.getString("courseId"),
        title = json.getString("title"),
        description = json.getString("description"),
        type = AssessmentType.valueOf(json.getString("type")),
        passThreshold = json.getInt("passThreshold"),
        questions = json.optJSONArray("questions")?.let { arr ->
            (0 until arr.length()).map { parseQuestion(arr.getJSONObject(it)) }
        },
        practicalBrief = json.optNullableString("practicalBrief"),
        gradingMethod = json.optEnum("gradingMethod", GradingMethod.AUTOMATIC),
        reviewStatus = json.optEnum("reviewStatus", ReviewStatus.DRAFT),
    )

    internal fun parseCompetency(json: JSONObject) = Competency(
        id = json.getString("id"),
        title = json.getString("title"),
        description = json.getString("description"),
        domain = json.getString("domain"),
        level = CompetencyLevel.valueOf(json.getString("level")),
        evidenceRequired = json.optInt("evidenceRequired", 1),
    )
}

// ── JSON extension helpers ──────────────────────────────────────────────

internal fun JSONObject.optStringList(key: String): List<String> {
    val arr = optJSONArray(key) ?: return emptyList()
    return (0 until arr.length()).map { arr.getString(it) }
}

internal fun JSONObject.optNullableString(key: String): String? {
    return if (isNull(key)) null else optString(key, "").takeIf { it.isNotEmpty() }
}

internal fun JSONObject.optNullableDouble(key: String): Double? {
    return if (isNull(key)) null else optDouble(key, Double.NaN).takeIf { !it.isNaN() }
}

internal inline fun <reified T : Enum<T>> JSONObject.optEnum(key: String, default: T): T {
    return try {
        val value = optString(key, "")
        if (value.isEmpty()) default else enumValueOf(value)
    } catch (e: Exception) {
        // android.util.Log is not available in unit tests; use println as fallback
        try {
            android.util.Log.w("ContentParsing", "Invalid enum value for key '$key', using default", e)
        } catch (_: Throwable) {
            // Running in unit test environment where Log is not mocked
        }
        default
    }
}

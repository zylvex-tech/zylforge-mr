package com.zylvex.zylforgetutorial.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.zylvex.zylforgetutorial.domain.education.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import org.json.JSONArray
import org.json.JSONObject

/**
 * Persists learner progress through the education hierarchy.
 *
 * Backed by DataStore — survives app restart, cleared on uninstall.
 * Progress is stored as JSON in a single DataStore key.
 *
 * Thread-safety: DataStore guarantees single-writer; reads use snapshots.
 */
class ProgressRepository(private val context: Context) {

    private val Context.progressStore: DataStore<Preferences> by preferencesDataStore(name = "zylforge_progress")

    private object Keys {
        val PROGRESS_JSON = stringPreferencesKey("progress_json")
    }

    // ── Public API ──────────────────────────────────────────────────────

    /** Observe the full path progress map (pathId → PathProgress). */
    val pathProgressMap: Flow<Map<String, PathProgress>> = context.progressStore.data
        .map { prefs ->
            val json = prefs[Keys.PROGRESS_JSON] ?: return@map emptyMap()
            parsePathProgressMap(json)
        }

    /** Record that a learner started or made progress in a lesson. */
    suspend fun updateLessonProgress(
        pathId: String,
        courseId: String,
        moduleId: String,
        lessonId: String,
        sectionIndex: Int,
        sectionsCompleted: Set<Int>,
        totalSections: Int,
    ) {
        context.progressStore.edit { prefs ->
            val current = parsePathProgressMap(prefs[Keys.PROGRESS_JSON] ?: "{}")
            val now = System.currentTimeMillis()

            val pathProg = current[pathId] ?: PathProgress(pathId = pathId)
            val courseProg = pathProg.courseProgress[courseId] ?: CourseProgress(courseId = courseId)
            val moduleProg = courseProg.moduleProgress[moduleId] ?: ModuleProgress(moduleId = moduleId)
            val existingLesson = moduleProg.lessonProgress[lessonId]

            val allDone = sectionsCompleted.size >= totalSections
            val lessonProg = (existingLesson ?: LessonProgress(lessonId = lessonId)).copy(
                sectionIndex = sectionIndex,
                sectionsCompleted = sectionsCompleted,
                lastAccessedAt = now,
                completedAt = if (allDone && existingLesson?.completedAt == null) now else existingLesson?.completedAt,
            )

            val updatedModuleProg = moduleProg.copy(
                lessonProgress = moduleProg.lessonProgress + (lessonId to lessonProg),
                completedAt = if (allModuleLessonsComplete(moduleProg.copy(
                    lessonProgress = moduleProg.lessonProgress + (lessonId to lessonProg)
                )) && moduleProg.completedAt == null) now else moduleProg.completedAt,
            )

            val updatedCourseProg = courseProg.copy(
                moduleProgress = courseProg.moduleProgress + (moduleId to updatedModuleProg),
                completedAt = if (allCourseModulesComplete(courseProg.copy(
                    moduleProgress = courseProg.moduleProgress + (moduleId to updatedModuleProg)
                )) && courseProg.completedAt == null) now else courseProg.completedAt,
            )

            val updatedPathProg = pathProg.copy(
                courseProgress = pathProg.courseProgress + (courseId to updatedCourseProg),
                completedAt = if (allPathCoursesComplete(pathProg.copy(
                    courseProgress = pathProg.courseProgress + (courseId to updatedCourseProg)
                )) && pathProg.completedAt == null) now else pathProg.completedAt,
            )

            prefs[Keys.PROGRESS_JSON] = serializePathProgressMap(current + (pathId to updatedPathProg))
        }
    }

    /** Record an assessment attempt. */
    suspend fun recordAssessmentAttempt(
        pathId: String,
        courseId: String,
        attempt: AssessmentAttempt,
    ) {
        context.progressStore.edit { prefs ->
            val current = parsePathProgressMap(prefs[Keys.PROGRESS_JSON] ?: "{}")
            val now = System.currentTimeMillis()

            val pathProg = current[pathId] ?: PathProgress(pathId = pathId)
            val courseProg = pathProg.courseProgress[courseId] ?: CourseProgress(courseId = courseId)
            val updatedAttempts = courseProg.assessmentAttempts.filter { it.attemptNumber != attempt.attemptNumber } + attempt

            val updatedCourseProg = courseProg.copy(
                assessmentAttempts = updatedAttempts,
            )

            val updatedPathProg = pathProg.copy(
                courseProgress = pathProg.courseProgress + (courseId to updatedCourseProg),
            )

            prefs[Keys.PROGRESS_JSON] = serializePathProgressMap(current + (pathId to updatedPathProg))
        }
    }

    /** Reset all progress (for testing or learner request). */
    suspend fun resetAll() {
        context.progressStore.edit { it.remove(Keys.PROGRESS_JSON) }
    }

    // ── Completion helpers ──────────────────────────────────────────────

    private fun allModuleLessonsComplete(mp: ModuleProgress): Boolean {
        return mp.lessonProgress.isNotEmpty() && mp.lessonProgress.values.all { it.isComplete }
    }

    private fun allCourseModulesComplete(cp: CourseProgress): Boolean {
        return cp.moduleProgress.isNotEmpty() && cp.moduleProgress.values.all { it.isComplete }
    }

    private fun allPathCoursesComplete(pp: PathProgress): Boolean {
        return pp.courseProgress.isNotEmpty() && pp.courseProgress.values.all { it.isComplete }
    }

    // ── Serialization ───────────────────────────────────────────────────

    private fun serializePathProgressMap(map: Map<String, PathProgress>): String {
        val root = JSONObject()
        map.forEach { (pathId, pp) ->
            root.put(pathId, serializePathProgress(pp))
        }
        return root.toString()
    }

    private fun serializePathProgress(pp: PathProgress): JSONObject {
        return JSONObject().apply {
            put("pathId", pp.pathId)
            put("startedAt", pp.startedAt)
            putOpt("completedAt", pp.completedAt)
            put("courseProgress", JSONObject().apply {
                pp.courseProgress.forEach { (courseId, cp) ->
                    put(courseId, serializeCourseProgress(cp))
                }
            })
        }
    }

    private fun serializeCourseProgress(cp: CourseProgress): JSONObject {
        return JSONObject().apply {
            put("courseId", cp.courseId)
            put("startedAt", cp.startedAt)
            putOpt("completedAt", cp.completedAt)
            put("moduleProgress", JSONObject().apply {
                cp.moduleProgress.forEach { (moduleId, mp) ->
                    put(moduleId, serializeModuleProgress(mp))
                }
            })
            put("assessmentAttempts", JSONArray().apply {
                cp.assessmentAttempts.forEach { put(serializeAssessmentAttempt(it)) }
            })
        }
    }

    private fun serializeModuleProgress(mp: ModuleProgress): JSONObject {
        return JSONObject().apply {
            put("moduleId", mp.moduleId)
            put("startedAt", mp.startedAt)
            putOpt("completedAt", mp.completedAt)
            put("lessonProgress", JSONObject().apply {
                mp.lessonProgress.forEach { (lessonId, lp) ->
                    put(lessonId, serializeLessonProgress(lp))
                }
            })
        }
    }

    private fun serializeLessonProgress(lp: LessonProgress): JSONObject {
        return JSONObject().apply {
            put("lessonId", lp.lessonId)
            put("sectionIndex", lp.sectionIndex)
            put("sectionsCompleted", JSONArray(lp.sectionsCompleted.toList().sorted()))
            put("startedAt", lp.startedAt)
            put("lastAccessedAt", lp.lastAccessedAt)
            putOpt("completedAt", lp.completedAt)
        }
    }

    private fun serializeAssessmentAttempt(attempt: AssessmentAttempt): JSONObject {
        return JSONObject().apply {
            put("assessmentId", attempt.assessmentId)
            put("attemptNumber", attempt.attemptNumber)
            put("startedAt", attempt.startedAt)
            putOpt("completedAt", attempt.completedAt)
            put("answers", JSONObject(attempt.answers))
            putOpt("score", attempt.score)
            putOpt("passed", attempt.passed)
            put("questionResults", JSONObject(attempt.questionResults))
        }
    }

    // ── Deserialization ─────────────────────────────────────────────────

    private fun parsePathProgressMap(json: String): Map<String, PathProgress> {
        if (json.isBlank() || json == "{}") return emptyMap()
        return try {
            val root = JSONObject(json)
            val result = mutableMapOf<String, PathProgress>()
            root.keys().forEach { pathId ->
                result[pathId] = parsePathProgress(root.getJSONObject(pathId))
            }
            result
        } catch (e: Exception) {
            android.util.Log.e("ProgressRepository", "Failed to parse progress JSON, resetting", e)
            emptyMap()
        }
    }

    private fun parsePathProgress(json: JSONObject): PathProgress {
        val courseMap = mutableMapOf<String, CourseProgress>()
        json.optJSONObject("courseProgress")?.let { cpJson ->
            cpJson.keys().forEach { courseId ->
                courseMap[courseId] = parseCourseProgress(cpJson.getJSONObject(courseId))
            }
        }
        return PathProgress(
            pathId = json.getString("pathId"),
            courseProgress = courseMap,
            startedAt = json.optLong("startedAt", 0L),
            completedAt = json.optLong("completedAt", 0L).takeIf { it > 0 },
        )
    }

    private fun parseCourseProgress(json: JSONObject): CourseProgress {
        val moduleMap = mutableMapOf<String, ModuleProgress>()
        json.optJSONObject("moduleProgress")?.let { mpJson ->
            mpJson.keys().forEach { moduleId ->
                moduleMap[moduleId] = parseModuleProgress(mpJson.getJSONObject(moduleId))
            }
        }
        val attempts = mutableListOf<AssessmentAttempt>()
        json.optJSONArray("assessmentAttempts")?.let { arr ->
            (0 until arr.length()).forEach { attempts.add(parseAssessmentAttempt(arr.getJSONObject(it))) }
        }
        return CourseProgress(
            courseId = json.getString("courseId"),
            moduleProgress = moduleMap,
            assessmentAttempts = attempts,
            startedAt = json.optLong("startedAt", 0L),
            completedAt = json.optLong("completedAt", 0L).takeIf { it > 0 },
        )
    }

    private fun parseModuleProgress(json: JSONObject): ModuleProgress {
        val lessonMap = mutableMapOf<String, LessonProgress>()
        json.optJSONObject("lessonProgress")?.let { lpJson ->
            lpJson.keys().forEach { lessonId ->
                lessonMap[lessonId] = parseLessonProgress(lpJson.getJSONObject(lessonId))
            }
        }
        return ModuleProgress(
            moduleId = json.getString("moduleId"),
            lessonProgress = lessonMap,
            startedAt = json.optLong("startedAt", 0L),
            completedAt = json.optLong("completedAt", 0L).takeIf { it > 0 },
        )
    }

    private fun parseLessonProgress(json: JSONObject): LessonProgress {
        val sectionsCompleted = mutableSetOf<Int>()
        json.optJSONArray("sectionsCompleted")?.let { arr ->
            (0 until arr.length()).forEach { sectionsCompleted.add(arr.getInt(it)) }
        }
        return LessonProgress(
            lessonId = json.getString("lessonId"),
            sectionIndex = json.optInt("sectionIndex", 0),
            sectionsCompleted = sectionsCompleted,
            startedAt = json.optLong("startedAt", 0L),
            lastAccessedAt = json.optLong("lastAccessedAt", 0L),
            completedAt = json.optLong("completedAt", 0L).takeIf { it > 0 },
        )
    }

    private fun parseAssessmentAttempt(json: JSONObject): AssessmentAttempt {
        val answers = mutableMapOf<String, String>()
        json.optJSONObject("answers")?.let { aJson ->
            aJson.keys().forEach { key -> answers[key] = aJson.getString(key) }
        }
        val questionResults = mutableMapOf<String, Boolean>()
        json.optJSONObject("questionResults")?.let { qrJson ->
            qrJson.keys().forEach { key -> questionResults[key] = qrJson.getBoolean(key) }
        }
        return AssessmentAttempt(
            assessmentId = json.getString("assessmentId"),
            attemptNumber = json.optInt("attemptNumber", 1),
            startedAt = json.optLong("startedAt", 0L),
            completedAt = json.optLong("completedAt", 0L).takeIf { it > 0 },
            answers = answers,
            score = json.optInt("score", -1).takeIf { it >= 0 },
            passed = if (json.has("passed") && !json.isNull("passed")) json.optBoolean("passed") else null,
            questionResults = questionResults,
        )
    }
}

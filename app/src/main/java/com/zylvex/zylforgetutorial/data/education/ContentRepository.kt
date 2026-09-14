package com.zylvex.zylforgetutorial.data.education

import android.content.Context
import com.zylvex.zylforgetutorial.domain.education.Assessment
import com.zylvex.zylforgetutorial.domain.education.Competency
import com.zylvex.zylforgetutorial.domain.education.ContentPackage
import com.zylvex.zylforgetutorial.domain.education.ContentValidator
import com.zylvex.zylforgetutorial.domain.education.Course
import com.zylvex.zylforgetutorial.domain.education.LearningPath
import com.zylvex.zylforgetutorial.domain.education.Lesson
import com.zylvex.zylforgetutorial.domain.education.Module
import com.zylvex.zylforgetutorial.domain.education.ValidationError

/**
 * Repository for loading and accessing education content.
 *
 * Content is bundled locally in assets/education/ and loaded deterministically.
 * Future: remote/download implementation behind interface.
 */
class ContentRepository(private val context: Context) {

    private var cachedPackage: ContentPackage? = null
    private var loadErrors: List<ValidationError> = emptyList()

    /**
     * Load the bundled content package.
     * Returns null only on hard I/O failure; validation errors are logged but
     * the package is still returned so the app degrades gracefully.
     */
    fun load(): ContentPackage? {
        cachedPackage?.let { return it }

        return try {
            val loader = ContentLoader(context)
            val pkg = loader.loadBundledPackage()

            val errors = ContentValidator.validate(pkg)
            if (errors.isNotEmpty()) {
                loadErrors = errors
                android.util.Log.w("ContentRepository",
                    "Content validation warnings (${errors.size}):\n${errors.joinToString("\n")}")
            } else {
                loadErrors = emptyList()
            }
            cachedPackage = pkg
            pkg
        } catch (e: Exception) {
            android.util.Log.e("ContentRepository", "Failed to load content", e)
            loadErrors = listOf(ValidationError("ContentPackage", "", "load", "Exception: ${e.message}"))
            null
        }
    }

    /** Get all learning paths. */
    fun getPaths(): List<LearningPath> = cachedPackage?.let { listOf(it.path) } ?: emptyList()

    /** Get a path by ID. */
    fun getPath(id: String): LearningPath? = cachedPackage?.path?.takeIf { it.id == id }

    /** Get courses for a path. */
    fun getCoursesForPath(pathId: String): List<Course> =
        cachedPackage?.courses?.filter { it.pathId == pathId } ?: emptyList()

    /** Get a course by ID. */
    fun getCourse(id: String): Course? = cachedPackage?.courses?.find { it.id == id }

    /** Get modules for a course. */
    fun getModulesForCourse(courseId: String): List<Module> =
        cachedPackage?.modules?.filter { it.courseId == courseId } ?: emptyList()

    /** Get a module by ID. */
    fun getModule(id: String): Module? = cachedPackage?.modules?.find { it.id == id }

    /** Get lessons for a module. */
    fun getLessonsForModule(moduleId: String): List<Lesson> =
        cachedPackage?.lessons?.filter { it.moduleId == moduleId } ?: emptyList()

    /** Get a lesson by ID. */
    fun getLesson(id: String): Lesson? = cachedPackage?.lessons?.find { it.id == id }

    /** Get assessments for a course. */
    fun getAssessmentsForCourse(courseId: String): List<Assessment> =
        cachedPackage?.assessments?.filter { it.courseId == courseId } ?: emptyList()

    /** Get competencies by ID. */
    fun getCompetency(id: String): Competency? = cachedPackage?.competencies?.find { it.id == id }

    /** Get the validation errors from the last load attempt. */
    fun getLoadErrors(): List<ValidationError> = loadErrors

    /** Force reload (e.g., after content update). */
    fun reload(): ContentPackage? {
        cachedPackage = null
        return load()
    }
}

package com.zylvex.zylforgetutorial.data

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.zylvex.zylforgetutorial.domain.education.AssessmentAttempt
import com.zylvex.zylforgetutorial.domain.education.PathProgress
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * Exposes learner progress to the Compose UI.
 *
 * Backed by [ProgressRepository] (DataStore). Single instance via Koin.
 */
class ProgressViewModel(application: Application) : AndroidViewModel(application) {

    private val repo = ProgressRepository(application)

    val pathProgressMap: StateFlow<Map<String, PathProgress>> =
        repo.pathProgressMap.stateIn(viewModelScope, SharingStarted.Eagerly, emptyMap())

    fun updateLessonProgress(
        pathId: String,
        courseId: String,
        moduleId: String,
        lessonId: String,
        sectionIndex: Int,
        sectionsCompleted: Set<Int>,
        totalSections: Int,
    ) = viewModelScope.launch {
        repo.updateLessonProgress(pathId, courseId, moduleId, lessonId, sectionIndex, sectionsCompleted, totalSections)
    }

    fun recordAssessmentAttempt(
        pathId: String,
        courseId: String,
        attempt: AssessmentAttempt,
    ) = viewModelScope.launch {
        repo.recordAssessmentAttempt(pathId, courseId, attempt)
    }

    fun resetAll() = viewModelScope.launch {
        repo.resetAll()
    }
}

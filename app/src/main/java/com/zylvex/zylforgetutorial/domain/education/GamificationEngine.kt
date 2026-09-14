package com.zylvex.zylforgetutorial.domain.education

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Gamification engine for the ZylForge education system.
 *
 * Manages XP, levels, streaks, badges, and progress analytics.
 * Persists state via DataStore — survives app restart, cleared on uninstall.
 *
 * XP Sources:
 *   - Question correct: 10 XP (15 for advanced)
 *   - Exercise complete: 25 XP (40 for advanced)
 *   - Lesson complete: 50 XP (75 for advanced)
 *   - Course complete: 100 XP (150 for advanced)
 *   - Daily streak: bonus XP (1.5x for beginner, 2x for advanced)
 *
 * Tiered experiences:
 *   - BEGINNER: encouraging copy, faster level-ups, completion badges
 *   - INTERMEDIATE: challenging copy, accuracy badges, standard XP
 *   - ADVANCED: professional copy, mastery badges, bonus XP
 */
class GamificationEngine(private val context: Context) {

    companion object {
        private const val TAG = "GamificationEngine"

        // XP awards (base values)
        const val XP_QUESTION_CORRECT = 10
        const val XP_EXERCISE_COMPLETE = 25
        const val XP_LESSON_COMPLETE = 50
        const val XP_COURSE_COMPLETE = 100
        const val XP_DAILY_STREAK_BONUS = 5 // per streak day

        // Level thresholds
        val LEVEL_THRESHOLDS = listOf(
            0 to "Apprentice",
            100 to "Engineer",
            300 to "Senior Engineer",
            600 to "Principal Engineer",
            1000 to "Fellow",
            1500 to "Master Engineer",
            2500 to "Grand Master",
            5000 to "ZylForge Legend",
        )

        // Badge definitions — tiered by difficulty
        val ALL_BADGES = listOf(
            // BEGINNER badges
            Badge("first-lesson", "First Steps", "Complete your first lesson", "🎯", 1, ContentLevel.BEGINNER),
            Badge("quiz-rookie", "Quiz Rookie", "Answer 5 questions correctly", "✏️", 5, ContentLevel.BEGINNER),
            Badge("streak-starter", "Streak Starter", "Maintain a 3-day streak", "🔥", 3, ContentLevel.BEGINNER),
            Badge("foundation-builder", "Foundation Builder", "Complete all beginner courses", "🧱", 3, ContentLevel.BEGINNER),

            // INTERMEDIATE badges
            Badge("quiz-master", "Quiz Master", "Answer 50 questions correctly", "🧠", 50, ContentLevel.INTERMEDIATE),
            Badge("streak-7", "Week Warrior", "Maintain a 7-day streak", "🔥", 7, ContentLevel.INTERMEDIATE),
            Badge("course-complete", "Course Champion", "Complete your first course", "🏆", 1, ContentLevel.INTERMEDIATE),
            Badge("exercise-10", "Hands-On Hero", "Complete 10 exercises", "🔧", 10, ContentLevel.INTERMEDIATE),
            Badge("boolean-master", "Boolean Master", "Complete the Boolean Operations course", "⚙️", 1, ContentLevel.INTERMEDIATE),
            Badge("feature-architect", "Feature Architect", "Complete the Detail Features course", "🏗️", 1, ContentLevel.INTERMEDIATE),
            Badge("precision-engineer", "Precision Engineer", "Score 80%+ on 10 quizzes", "🎯", 10, ContentLevel.INTERMEDIATE),

            // ADVANCED badges
            Badge("streak-30", "Monthly Master", "Maintain a 30-day streak", "⚡", 30, ContentLevel.ADVANCED),
            Badge("all-beginner", "Foundation Master", "Complete all beginner courses with 90%+ accuracy", "💎", 3, ContentLevel.ADVANCED),
            Badge("perfect-lesson", "Perfect Score", "Get 100% on an advanced lesson quiz", "💯", 1, ContentLevel.ADVANCED),
            Badge("material-expert", "Material Expert", "Complete all material-related lessons", "🔩", 3, ContentLevel.ADVANCED),
            Badge("fea-explorer", "FEA Explorer", "Complete all FEA lessons", "📊", 2, ContentLevel.ADVANCED),
            Badge("grand-scholar", "Grand Scholar", "Complete all courses", "🎓", 10, ContentLevel.ADVANCED),
            Badge("marathon-mind", "Marathon Mind", "Maintain a 60-day streak", "🏃", 60, ContentLevel.ADVANCED),
        )
    }

    private val scope = CoroutineScope(Dispatchers.IO)

    // DataStore for persistence
    private val Context.gamificationStore: DataStore<Preferences> by preferencesDataStore(name = "zylforge_gamification")

    private object Keys {
        val PLAYER_STATE_JSON = stringPreferencesKey("player_state_json")
        val UNLOCKED_BADGES_JSON = stringPreferencesKey("unlocked_badges_json")
        val COURSE_PROGRESS_JSON = stringPreferencesKey("course_progress_json")
    }

    // ── State ───────────────────────────────────────────────────────────

    private val _playerState = MutableStateFlow(PlayerState())
    val playerState: StateFlow<PlayerState> = _playerState.asStateFlow()

    private val _unlockedBadges = MutableStateFlow<List<UnlockedBadge>>(emptyList())
    val unlockedBadges: StateFlow<List<UnlockedBadge>> = _unlockedBadges.asStateFlow()

    private val _courseProgress = MutableStateFlow<Map<String, GamificationCourseProgress>>(emptyMap())
    val courseProgress: StateFlow<Map<String, GamificationCourseProgress>> = _courseProgress.asStateFlow()

    // Event flow for XP gain popups
    private val _xpGainEvent = MutableStateFlow<XpGainEvent?>(null)
    val xpGainEvent: StateFlow<XpGainEvent?> = _xpGainEvent.asStateFlow()

    // Event flow for badge unlocks
    private val _badgeUnlockEvent = MutableStateFlow<BadgeUnlockEvent?>(null)
    val badgeUnlockEvent: StateFlow<BadgeUnlockEvent?> = _badgeUnlockEvent.asStateFlow()

    // Event flow for level ups
    private val _levelUpEvent = MutableStateFlow<LevelUpEvent?>(null)
    val levelUpEvent: StateFlow<LevelUpEvent?> = _levelUpEvent.asStateFlow()

    init {
        // Load persisted state on initialization
        scope.launch { loadState() }
    }

    // ── XP & Level ─────────────────────────────────────────────────────

    /**
     * Award XP with tiered multipliers.
     *
     * @param amount Base XP amount
     * @param source Description of XP source
     * @param level Content level for tiered multiplier
     */
    fun awardXP(amount: Int, source: String, level: ContentLevel = ContentLevel.BEGINNER) {
        val multiplier = getXpMultiplier(level)
        val actualAmount = (amount * multiplier).toInt()

        val current = _playerState.value
        val newXP = current.totalXP + actualAmount
        val newLevel = calculateLevel(newXP)
        val leveledUp = newLevel > current.level

        _playerState.value = current.copy(
            totalXP = newXP,
            level = newLevel,
            levelName = getLevelName(newXP),
        )

        // Emit XP gain event for animation
        _xpGainEvent.value = XpGainEvent(actualAmount, source, level)

        if (leveledUp) {
            SafeLog.d(TAG, "Level up! Now level $newLevel (${getLevelName(newXP)})")
            _levelUpEvent.value = LevelUpEvent(newLevel, getLevelName(newXP))
        }

        checkBadges()
        persistState()
    }

    /**
     * Get XP multiplier based on content level.
     *
     * BEGINNER: 1.0x (standard)
     * INTERMEDIATE: 1.0x (standard)
     * ADVANCED: 1.5x (bonus for harder content)
     */
    private fun getXpMultiplier(level: ContentLevel): Float {
        return when (level) {
            ContentLevel.BEGINNER -> 1.0f
            ContentLevel.INTERMEDIATE -> 1.0f
            ContentLevel.ADVANCED -> 1.5f
            ContentLevel.EXPERT -> 2.0f
        }
    }

    private fun calculateLevel(xp: Int): Int {
        return LEVEL_THRESHOLDS.indexOfLast { xp >= it.first }
    }

    private fun getLevelName(xp: Int): String {
        return LEVEL_THRESHOLDS.last { xp >= it.first }.second
    }

    fun getXPForNextLevel(): Int {
        val currentXP = _playerState.value.totalXP
        val nextThreshold = LEVEL_THRESHOLDS.firstOrNull { it.first > currentXP }
        return nextThreshold?.first ?: currentXP
    }

    fun getLevelProgress(): Float {
        val currentXP = _playerState.value.totalXP
        val currentThreshold = LEVEL_THRESHOLDS.last { currentXP >= it.first }.first
        val nextThreshold = LEVEL_THRESHOLDS.firstOrNull { it.first > currentXP }?.first ?: currentXP
        return if (nextThreshold > currentThreshold) {
            (currentXP - currentThreshold).toFloat() / (nextThreshold - currentThreshold).toFloat()
        } else {
            1f
        }
    }

    fun clearXpGainEvent() {
        _xpGainEvent.value = null
    }

    fun clearBadgeUnlockEvent() {
        _badgeUnlockEvent.value = null
    }

    fun clearLevelUpEvent() {
        _levelUpEvent.value = null
    }

    // ── Streaks ────────────────────────────────────────────────────────

    fun recordActivity() {
        val current = _playerState.value
        val now = System.currentTimeMillis()
        val lastActivity = current.lastActivityTime

        val isConsecutiveDay = if (lastActivity > 0) {
            val daysBetween = TimeUnit.MILLISECONDS.toDays(now - lastActivity)
            daysBetween == 1L
        } else {
            true // First activity
        }

        val isSameDay = if (lastActivity > 0) {
            val daysBetween = TimeUnit.MILLISECONDS.toDays(now - lastActivity)
            daysBetween == 0L
        } else {
            false
        }

        val newStreak = when {
            isSameDay -> current.currentStreak // Same day, no change
            isConsecutiveDay -> current.currentStreak + 1 // Next day, increment
            else -> 1 // Streak broken, reset to 1
        }

        val newLongestStreak = maxOf(current.longestStreak, newStreak)

        _playerState.value = current.copy(
            currentStreak = newStreak,
            longestStreak = newLongestStreak,
            lastActivityTime = now,
            totalDaysActive = if (!isSameDay) current.totalDaysActive + 1 else current.totalDaysActive,
        )

        // Streak bonus XP (with level multiplier)
        if (!isSameDay && newStreak > 1) {
            val bonusXP = XP_DAILY_STREAK_BONUS * newStreak
            awardXP(bonusXP, "streak-$newStreak", ContentLevel.BEGINNER)
        }

        checkBadges()
        persistState()
    }

    // ── Lesson/Course Progress ─────────────────────────────────────────

    /**
     * Record lesson completion with level-aware XP.
     *
     * @param lessonId Lesson identifier
     * @param courseId Course identifier
     * @param score Quiz score (0-100)
     * @param level Content level for XP calculation
     */
    fun recordLessonComplete(
        lessonId: String,
        courseId: String,
        score: Int,
        level: ContentLevel = ContentLevel.BEGINNER,
        questionsAnswered: Int = 0,
        questionsCorrect: Int = 0,
    ) {
        val current = _playerState.value
        _playerState.value = current.copy(
            lessonsCompleted = current.lessonsCompleted + lessonId,
            questionsAnswered = current.questionsAnswered + if (questionsAnswered > 0) questionsAnswered else score,
            questionsCorrect = current.questionsCorrect + if (questionsCorrect > 0) questionsCorrect else score,
        )

        awardXP(XP_LESSON_COMPLETE, "lesson-$lessonId", level)

        if (score == 100) {
            // Track perfect scores for badge
            _playerState.value = _playerState.value.copy(
                perfectLessons = _playerState.value.perfectLessons + lessonId
            )
        }

        // Update course progress
        val courseMap = _courseProgress.value.toMutableMap()
        val existing = courseMap[courseId] ?: GamificationCourseProgress(courseId)
        courseMap[courseId] = existing.copy(
            lessonsCompleted = existing.lessonsCompleted + lessonId,
            lastAccessTime = System.currentTimeMillis(),
        )
        _courseProgress.value = courseMap

        recordActivity()
        checkBadges()
        persistState()
    }

    fun recordCourseComplete(courseId: String, level: ContentLevel = ContentLevel.BEGINNER) {
        awardXP(XP_COURSE_COMPLETE, "course-$courseId", level)

        val courseMap = _courseProgress.value.toMutableMap()
        val existing = courseMap[courseId] ?: GamificationCourseProgress(courseId)
        courseMap[courseId] = existing.copy(isCompleted = true)
        _courseProgress.value = courseMap

        checkBadges()
        persistState()
    }

    /**
     * Record a question answer with level-aware XP.
     *
     * @param correct Whether the answer was correct
     * @param level Content level for XP calculation
     */
    fun recordQuestionAnswered(correct: Boolean, level: ContentLevel = ContentLevel.BEGINNER) {
        val current = _playerState.value
        _playerState.value = current.copy(
            questionsAnswered = current.questionsAnswered + 1,
            questionsCorrect = if (correct) current.questionsCorrect + 1 else current.questionsCorrect,
        )

        if (correct) {
            awardXP(XP_QUESTION_CORRECT, "question", level)
        }

        recordActivity()
        persistState()
    }

    /**
     * Record exercise completion with level-aware XP.
     *
     * @param exerciseId Exercise identifier
     * @param level Content level for XP calculation
     */
    fun recordExerciseComplete(exerciseId: String, level: ContentLevel = ContentLevel.BEGINNER) {
        val current = _playerState.value
        _playerState.value = current.copy(
            exercisesCompleted = current.exercisesCompleted + exerciseId,
        )

        awardXP(XP_EXERCISE_COMPLETE, "exercise-$exerciseId", level)
        recordActivity()
        checkBadges()
        persistState()
    }

    // ── Badges ─────────────────────────────────────────────────────────

    private fun checkBadges() {
        val state = _playerState.value
        val current = _unlockedBadges.value.map { it.badgeId }.toSet()
        val newBadges = mutableListOf<UnlockedBadge>()

        // BEGINNER badges
        if ("first-lesson" !in current && state.lessonsCompleted.isNotEmpty()) {
            newBadges.add(UnlockedBadge("first-lesson", System.currentTimeMillis()))
        }
        if ("quiz-rookie" !in current && state.questionsCorrect >= 5) {
            newBadges.add(UnlockedBadge("quiz-rookie", System.currentTimeMillis()))
        }
        if ("streak-starter" !in current && state.currentStreak >= 3) {
            newBadges.add(UnlockedBadge("streak-starter", System.currentTimeMillis()))
        }
        if ("foundation-builder" !in current && areAllBeginnerCoursesComplete()) {
            newBadges.add(UnlockedBadge("foundation-builder", System.currentTimeMillis()))
        }

        // INTERMEDIATE badges
        if ("quiz-master" !in current && state.questionsCorrect >= 50) {
            newBadges.add(UnlockedBadge("quiz-master", System.currentTimeMillis()))
        }
        if ("streak-7" !in current && state.currentStreak >= 7) {
            newBadges.add(UnlockedBadge("streak-7", System.currentTimeMillis()))
        }
        if ("course-complete" !in current && _courseProgress.value.values.any { it.isCompleted }) {
            newBadges.add(UnlockedBadge("course-complete", System.currentTimeMillis()))
        }
        if ("exercise-10" !in current && state.exercisesCompleted.size >= 10) {
            newBadges.add(UnlockedBadge("exercise-10", System.currentTimeMillis()))
        }
        if ("boolean-master" !in current && isCourseComplete("boolean-operations")) {
            newBadges.add(UnlockedBadge("boolean-master", System.currentTimeMillis()))
        }
        if ("feature-architect" !in current && isCourseComplete("detail-features")) {
            newBadges.add(UnlockedBadge("feature-architect", System.currentTimeMillis()))
        }
        if ("precision-engineer" !in current && getHighAccuracyQuizCount() >= 10) {
            newBadges.add(UnlockedBadge("precision-engineer", System.currentTimeMillis()))
        }

        // ADVANCED badges
        if ("streak-30" !in current && state.currentStreak >= 30) {
            newBadges.add(UnlockedBadge("streak-30", System.currentTimeMillis()))
        }
        if ("all-beginner" !in current && areAllBeginnerCoursesComplete() && getBeginnerAccuracy() >= 0.9f) {
            newBadges.add(UnlockedBadge("all-beginner", System.currentTimeMillis()))
        }
        if ("perfect-lesson" !in current && state.perfectLessons.isNotEmpty()) {
            newBadges.add(UnlockedBadge("perfect-lesson", System.currentTimeMillis()))
        }
        if ("material-expert" !in current && areMaterialLessonsComplete()) {
            newBadges.add(UnlockedBadge("material-expert", System.currentTimeMillis()))
        }
        if ("fea-explorer" !in current && areFeaLessonsComplete()) {
            newBadges.add(UnlockedBadge("fea-explorer", System.currentTimeMillis()))
        }
        if ("grand-scholar" !in current && areAllCoursesComplete()) {
            newBadges.add(UnlockedBadge("grand-scholar", System.currentTimeMillis()))
        }
        if ("marathon-mind" !in current && state.currentStreak >= 60) {
            newBadges.add(UnlockedBadge("marathon-mind", System.currentTimeMillis()))
        }

        if (newBadges.isNotEmpty()) {
            _unlockedBadges.value = _unlockedBadges.value + newBadges
            newBadges.forEach { badge ->
                SafeLog.d(TAG, "Badge unlocked: ${badge.badgeId}")
                _badgeUnlockEvent.value = BadgeUnlockEvent(
                    badgeId = badge.badgeId,
                    badgeName = ALL_BADGES.find { it.id == badge.badgeId }?.name ?: badge.badgeId,
                    badgeIcon = ALL_BADGES.find { it.id == badge.badgeId }?.icon ?: "🏆"
                )
            }
            persistState()
        }
    }

    private fun areAllBeginnerCoursesComplete(): Boolean {
        val beginnerCourses = listOf("cad-foundations", "primitive-modelling", "profile-to-form")
        return beginnerCourses.all { courseId ->
            _courseProgress.value[courseId]?.isCompleted == true
        }
    }

    private fun isCourseComplete(courseId: String): Boolean {
        return _courseProgress.value[courseId]?.isCompleted == true
    }

    private fun areAllCoursesComplete(): Boolean {
        val allCourses = listOf(
            "cad-foundations", "primitive-modelling", "profile-to-form",
            "boolean-operations", "detail-features", "loft-sweep",
            "assembly-intro", "engineering-analysis", "surface-modelling", "cam-manufacturing"
        )
        return allCourses.all { courseId ->
            _courseProgress.value[courseId]?.isCompleted == true
        }
    }

    private fun areMaterialLessonsComplete(): Boolean {
        val materialLessons = listOf("lesson-materials", "lesson-fea")
        return materialLessons.all { lessonId ->
            _playerState.value.lessonsCompleted.contains(lessonId)
        }
    }

    private fun areFeaLessonsComplete(): Boolean {
        val feaLessons = listOf("lesson-fea")
        return feaLessons.all { lessonId ->
            _playerState.value.lessonsCompleted.contains(lessonId)
        }
    }

    private fun getHighAccuracyQuizCount(): Int {
        // Track quizzes with 80%+ accuracy
        return _playerState.value.highAccuracyQuizzes
    }

    private fun getBeginnerAccuracy(): Float {
        // Calculate accuracy for beginner content
        val total = _playerState.value.beginnerQuestionsAnswered
        val correct = _playerState.value.beginnerQuestionsCorrect
        return if (total > 0) correct.toFloat() / total.toFloat() else 0f
    }

    // ── Analytics ──────────────────────────────────────────────────────

    fun getAccuracy(): Float {
        val state = _playerState.value
        return if (state.questionsAnswered > 0) {
            state.questionsCorrect.toFloat() / state.questionsAnswered.toFloat()
        } else {
            0f
        }
    }

    fun getCourseCompletion(courseId: String): Float {
        val progress = _courseProgress.value[courseId] ?: return 0f
        return when {
            progress.isCompleted -> 1f
            progress.lessonsCompleted.isNotEmpty() -> 0.5f
            else -> 0f
        }
    }

    // ── Tiered Messaging ───────────────────────────────────────────────

    /**
     * Get encouraging message based on content level and performance.
     */
    fun getEncouragingMessage(level: ContentLevel, score: Int): String {
        return when (level) {
            ContentLevel.BEGINNER -> when {
                score == 100 -> "Perfect! You're building a strong foundation! 🌟"
                score >= 80 -> "Great work! Keep learning! 💪"
                score >= 60 -> "Good effort! Practice makes perfect! 📚"
                else -> "Keep trying! Every expert was once a beginner! 🌱"
            }
            ContentLevel.INTERMEDIATE -> when {
                score == 100 -> "Excellent! You think like an engineer! ⚙️"
                score >= 80 -> "Strong performance! You're mastering these concepts! 🎯"
                score >= 60 -> "Solid understanding! Keep pushing your limits! 💡"
                else -> "Challenging material — review and try again! 🔍"
            }
            ContentLevel.ADVANCED -> when {
                score == 100 -> "Outstanding! Industry-standard mastery! 🏆"
                score >= 80 -> "Impressive! You're ready for professional work! 💼"
                score >= 60 -> "Good grasp of advanced concepts! Keep refining! 📊"
                else -> "Advanced material requires deep understanding — study the fundamentals! 🧠"
            }
            ContentLevel.EXPERT -> when {
                score == 100 -> "Exceptional! You've achieved expert-level understanding! 👑"
                score >= 80 -> "Expert-level performance! You're among the elite! ⭐"
                score >= 60 -> "Strong foundation for expert work! Continue mastering! 🔬"
                else -> "Expert content demands precision — review the core principles! 📐"
            }
        }
    }

    /**
     * Get streak encouragement message.
     */
    fun getStreakMessage(streak: Int): String {
        return when {
            streak >= 30 -> "Incredible dedication! $streak days straight! 🔥🔥🔥"
            streak >= 14 -> "Two weeks strong! You're on fire! 🔥🔥"
            streak >= 7 -> "One week streak! Keep the momentum! 🔥"
            streak >= 3 -> "Building consistency! $streak days in a row! ✨"
            streak >= 1 -> "Great start! Come back tomorrow to build your streak! 💫"
            else -> "Start your learning streak today! 🌟"
        }
    }

    // ── Persistence ────────────────────────────────────────────────────

    private fun persistState() {
        scope.launch {
            try {
                context.gamificationStore.edit { prefs ->
                    // Save player state
                    prefs[Keys.PLAYER_STATE_JSON] = serializePlayerState(_playerState.value)

                    // Save unlocked badges
                    prefs[Keys.UNLOCKED_BADGES_JSON] = serializeUnlockedBadges(_unlockedBadges.value)

                    // Save course progress
                    prefs[Keys.COURSE_PROGRESS_JSON] = serializeCourseProgressMap(_courseProgress.value)
                }
            } catch (e: Exception) {
                SafeLog.e(TAG, "Failed to persist gamification state", e)
            }
        }
    }

    private suspend fun loadState() {
        try {
            context.gamificationStore.data.collect { prefs ->
                // Load player state
                prefs[Keys.PLAYER_STATE_JSON]?.let { json ->
                    _playerState.value = parsePlayerState(json)
                }

                // Load unlocked badges
                prefs[Keys.UNLOCKED_BADGES_JSON]?.let { json ->
                    _unlockedBadges.value = parseUnlockedBadges(json)
                }

                // Load course progress
                prefs[Keys.COURSE_PROGRESS_JSON]?.let { json ->
                    _courseProgress.value = parseCourseProgressMap(json)
                }
            }
        } catch (e: Exception) {
            SafeLog.e(TAG, "Failed to load gamification state", e)
        }
    }

    // ── Serialization ──────────────────────────────────────────────────

    private fun serializePlayerState(state: PlayerState): String {
        return JSONObject().apply {
            put("totalXP", state.totalXP)
            put("level", state.level)
            put("levelName", state.levelName)
            put("currentStreak", state.currentStreak)
            put("longestStreak", state.longestStreak)
            put("lastActivityTime", state.lastActivityTime)
            put("totalDaysActive", state.totalDaysActive)
            put("lessonsCompleted", JSONArray(state.lessonsCompleted.toList()))
            put("exercisesCompleted", JSONArray(state.exercisesCompleted.toList()))
            put("questionsAnswered", state.questionsAnswered)
            put("questionsCorrect", state.questionsCorrect)
            put("perfectLessons", JSONArray(state.perfectLessons.toList()))
            put("highAccuracyQuizzes", state.highAccuracyQuizzes)
            put("beginnerQuestionsAnswered", state.beginnerQuestionsAnswered)
            put("beginnerQuestionsCorrect", state.beginnerQuestionsCorrect)
        }.toString()
    }

    private fun parsePlayerState(json: String): PlayerState {
        val obj = JSONObject(json)
        val lessonsCompleted = mutableSetOf<String>()
        obj.optJSONArray("lessonsCompleted")?.let { arr ->
            (0 until arr.length()).forEach { lessonsCompleted.add(arr.getString(it)) }
        }
        val exercisesCompleted = mutableSetOf<String>()
        obj.optJSONArray("exercisesCompleted")?.let { arr ->
            (0 until arr.length()).forEach { exercisesCompleted.add(arr.getString(it)) }
        }
        val perfectLessons = mutableSetOf<String>()
        obj.optJSONArray("perfectLessons")?.let { arr ->
            (0 until arr.length()).forEach { perfectLessons.add(arr.getString(it)) }
        }
        return PlayerState(
            totalXP = obj.optInt("totalXP", 0),
            level = obj.optInt("level", 0),
            levelName = obj.optString("levelName", "Apprentice"),
            currentStreak = obj.optInt("currentStreak", 0),
            longestStreak = obj.optInt("longestStreak", 0),
            lastActivityTime = obj.optLong("lastActivityTime", 0L),
            totalDaysActive = obj.optInt("totalDaysActive", 0),
            lessonsCompleted = lessonsCompleted,
            exercisesCompleted = exercisesCompleted,
            questionsAnswered = obj.optInt("questionsAnswered", 0),
            questionsCorrect = obj.optInt("questionsCorrect", 0),
            perfectLessons = perfectLessons,
            highAccuracyQuizzes = obj.optInt("highAccuracyQuizzes", 0),
            beginnerQuestionsAnswered = obj.optInt("beginnerQuestionsAnswered", 0),
            beginnerQuestionsCorrect = obj.optInt("beginnerQuestionsCorrect", 0),
        )
    }

    private fun serializeUnlockedBadges(badges: List<UnlockedBadge>): String {
        val arr = JSONArray()
        badges.forEach { badge ->
            arr.put(JSONObject().apply {
                put("badgeId", badge.badgeId)
                put("unlockedAt", badge.unlockedAt)
            })
        }
        return arr.toString()
    }

    private fun parseUnlockedBadges(json: String): List<UnlockedBadge> {
        val arr = JSONArray(json)
        val result = mutableListOf<UnlockedBadge>()
        (0 until arr.length()).forEach { i ->
            val obj = arr.getJSONObject(i)
            result.add(UnlockedBadge(
                badgeId = obj.getString("badgeId"),
                unlockedAt = obj.getLong("unlockedAt")
            ))
        }
        return result
    }

    private fun serializeCourseProgressMap(map: Map<String, GamificationCourseProgress>): String {
        val obj = JSONObject()
        map.forEach { (courseId, progress) ->
            obj.put(courseId, JSONObject().apply {
                put("courseId", progress.courseId)
                put("lessonsCompleted", JSONArray(progress.lessonsCompleted.toList()))
                put("isCompleted", progress.isCompleted)
                put("lastAccessTime", progress.lastAccessTime)
            })
        }
        return obj.toString()
    }

    private fun parseCourseProgressMap(json: String): Map<String, GamificationCourseProgress> {
        val obj = JSONObject(json)
        val result = mutableMapOf<String, GamificationCourseProgress>()
        obj.keys().forEach { courseId ->
            val progressObj = obj.getJSONObject(courseId)
            val lessonsCompleted = mutableSetOf<String>()
            progressObj.optJSONArray("lessonsCompleted")?.let { arr ->
                (0 until arr.length()).forEach { lessonsCompleted.add(arr.getString(it)) }
            }
            result[courseId] = GamificationCourseProgress(
                courseId = progressObj.getString("courseId"),
                lessonsCompleted = lessonsCompleted,
                isCompleted = progressObj.optBoolean("isCompleted", false),
                lastAccessTime = progressObj.optLong("lastAccessTime", 0L)
            )
        }
        return result
    }
}

// ── Data Models ──────────────────────────────────────────────────────

data class PlayerState(
    val totalXP: Int = 0,
    val level: Int = 0,
    val levelName: String = "Apprentice",
    val currentStreak: Int = 0,
    val longestStreak: Int = 0,
    val lastActivityTime: Long = 0L,
    val totalDaysActive: Int = 0,
    val lessonsCompleted: Set<String> = emptySet(),
    val exercisesCompleted: Set<String> = emptySet(),
    val questionsAnswered: Int = 0,
    val questionsCorrect: Int = 0,
    val perfectLessons: Set<String> = emptySet(),
    val highAccuracyQuizzes: Int = 0,
    val beginnerQuestionsAnswered: Int = 0,
    val beginnerQuestionsCorrect: Int = 0,
)

data class Badge(
    val id: String,
    val name: String,
    val description: String,
    val icon: String,
    val threshold: Int,
    val tier: ContentLevel,
)

data class UnlockedBadge(
    val badgeId: String,
    val unlockedAt: Long,
)

data class GamificationCourseProgress(
    val courseId: String,
    val lessonsCompleted: Set<String> = emptySet(),
    val isCompleted: Boolean = false,
    val lastAccessTime: Long = 0L,
)

// ── Event Models ─────────────────────────────────────────────────────

data class XpGainEvent(
    val amount: Int,
    val source: String,
    val level: ContentLevel,
)

data class BadgeUnlockEvent(
    val badgeId: String,
    val badgeName: String,
    val badgeIcon: String,
)

data class LevelUpEvent(
    val newLevel: Int,
    val levelName: String,
)

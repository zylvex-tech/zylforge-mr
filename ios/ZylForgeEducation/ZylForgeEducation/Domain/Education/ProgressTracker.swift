import Foundation

// MARK: - Learning Progress

/// Tracks a learner's progress through the content hierarchy.
@MainActor
final class ProgressTracker: ObservableObject, Codable {
    /// Path completion states.
    @Published var completedPaths: Set<String> = []
    /// Course completion states.
    @Published var completedCourses: Set<String> = []
    /// Module completion states.
    @Published var completedModules: Set<String> = []
    /// Lesson completion states.
    @Published var completedLessons: Set<String> = []
    /// Section completion states (key: "lessonId:sectionId").
    @Published var completedSections: Set<String> = []
    /// Quiz results (key: "lessonId:sectionId").
    @Published var quizResults: [String: QuizResult] = []
    /// Last accessed lesson ID.
    @Published var lastAccessedLessonId: String?
    /// Last accessed timestamp.
    @Published var lastAccessedTimestamp: Date?

    // MARK: - Codable

    enum CodingKeys: String, CodingKey {
        case completedPaths, completedCourses, completedModules, completedLessons
        case completedSections, quizResults, lastAccessedLessonId, lastAccessedTimestamp
    }

    nonisolated init() {}

    nonisolated init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let completedPaths = try container.decode(Set<String>.self, forKey: .completedPaths)
        let completedCourses = try container.decode(Set<String>.self, forKey: .completedCourses)
        let completedModules = try container.decode(Set<String>.self, forKey: .completedModules)
        let completedLessons = try container.decode(Set<String>.self, forKey: .completedLessons)
        let completedSections = try container.decode(Set<String>.self, forKey: .completedSections)
        let quizResults = try container.decode([String: QuizResult].self, forKey: .quizResults)
        let lastAccessedLessonId = try container.decodeIfPresent(String.self, forKey: .lastAccessedLessonId)
        let lastAccessedTimestamp = try container.decodeIfPresent(Date.self, forKey: .lastAccessedTimestamp)

        // Must set @Published properties on main actor
        DispatchQueue.main.async {
            self.completedPaths = completedPaths
            self.completedCourses = completedCourses
            self.completedModules = completedModules
            self.completedLessons = completedLessons
            self.completedSections = completedSections
            self.quizResults = quizResults
            self.lastAccessedLessonId = lastAccessedLessonId
            self.lastAccessedTimestamp = lastAccessedTimestamp
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(completedPaths, forKey: .completedPaths)
        try container.encode(completedCourses, forKey: .completedCourses)
        try container.encode(completedModules, forKey: .completedModules)
        try container.encode(completedLessons, forKey: .completedLessons)
        try container.encode(completedSections, forKey: .completedSections)
        try container.encode(quizResults, forKey: .quizResults)
        try container.encodeIfPresent(lastAccessedLessonId, forKey: .lastAccessedLessonId)
        try container.encodeIfPresent(lastAccessedTimestamp, forKey: .lastAccessedTimestamp)
    }

    // MARK: - Progress Updates

    /// Mark a lesson as complete.
    func markLessonComplete(_ lessonId: String) {
        completedLessons.insert(lessonId)
        lastAccessedLessonId = lessonId
        lastAccessedTimestamp = Date()
    }

    /// Mark a section as complete within a lesson.
    func markSectionComplete(lessonId: String, sectionId: String) {
        let key = "\(lessonId):\(sectionId)"
        completedSections.insert(key)
        lastAccessedLessonId = lessonId
        lastAccessedTimestamp = Date()
    }

    /// Record a quiz result.
    func recordQuizResult(lessonId: String, sectionId: String, result: QuizResult) {
        let key = "\(lessonId):\(sectionId)"
        quizResults[key] = result
        lastAccessedLessonId = lessonId
        lastAccessedTimestamp = Date()
    }

    /// Check if a section is complete.
    func isSectionComplete(lessonId: String, sectionId: String) -> Bool {
        completedSections.contains("\(lessonId):\(sectionId)")
    }

    /// Check if a lesson is complete.
    func isLessonComplete(_ lessonId: String) -> Bool {
        completedLessons.contains(lessonId)
    }

    /// Calculate progress percentage for a lesson based on its sections.
    func lessonProgress(lessonId: String, totalSections: Int) -> Double {
        guard totalSections > 0 else { return 0 }
        let completedCount = completedSections.filter { $0.hasPrefix("\(lessonId):") }.count
        return Double(completedCount) / Double(totalSections)
    }

    /// Calculate overall progress across all lessons in a package.
    func overallProgress(totalLessons: Int) -> Double {
        guard totalLessons > 0 else { return 0 }
        return Double(completedLessons.count) / Double(totalLessons)
    }

    /// Update last accessed lesson (without marking complete).
    func updateLastAccessed(lessonId: String) {
        lastAccessedLessonId = lessonId
        lastAccessedTimestamp = Date()
    }

    /// Reset all progress.
    func reset() {
        completedPaths.removeAll()
        completedCourses.removeAll()
        completedModules.removeAll()
        completedLessons.removeAll()
        completedSections.removeAll()
        quizResults.removeAll()
        lastAccessedLessonId = nil
        lastAccessedTimestamp = nil
    }
}

// MARK: - Quiz Result

/// Stores the result of a quiz attempt.
struct QuizResult: Codable {
    let lessonId: String
    let sectionId: String
    let totalQuestions: Int
    let correctAnswers: Int
    let score: Double // 0.0 to 1.0
    let answers: [String: String] // questionId -> selectedAnswerId
    let timestamp: Date

    init(
        lessonId: String,
        sectionId: String,
        totalQuestions: Int,
        correctAnswers: Int,
        answers: [String: String]
    ) {
        self.lessonId = lessonId
        self.sectionId = sectionId
        self.totalQuestions = totalQuestions
        self.correctAnswers = correctAnswers
        self.score = totalQuestions > 0 ? Double(correctAnswers) / Double(totalQuestions) : 0
        self.answers = answers
        self.timestamp = Date()
    }
}

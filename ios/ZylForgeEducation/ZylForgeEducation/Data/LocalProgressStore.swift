import Foundation

// MARK: - Local Progress Store

/// Persists learning progress to a JSON file in the Documents directory.
@MainActor
final class LocalProgressStore: ObservableObject {

    /// Shared instance.
    static let shared = LocalProgressStore()

    /// The current progress.
    @Published private(set) var progress = ProgressTracker()

    private let fileName = "learning_progress.json"
    private let encoder: JSONEncoder = {
        let encoder = JSONEncoder()
        encoder.keyEncodingStrategy = .convertToSnakeCase
        encoder.outputFormatting = .prettyPrinted
        return encoder
    }()

    private let decoder: JSONDecoder = {
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        return decoder
    }()

    private var fileURL: URL {
        let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first!
        return documents.appendingPathComponent(fileName)
    }

    private init() {
        load()
    }

    // MARK: - Persistence

    /// Load progress from disk.
    func load() {
        let url = fileURL
        guard FileManager.default.fileExists(atPath: url.path) else {
            progress = ProgressTracker()
            return
        }

        do {
            let data = try Data(contentsOf: url)
            progress = try decoder.decode(ProgressTracker.self, from: data)
        } catch {
            print("Failed to load progress: \(error.localizedDescription)")
            progress = ProgressTracker()
        }
    }

    /// Save progress to disk.
    func save() {
        do {
            let data = try encoder.encode(progress)
            try data.write(to: fileURL, options: .atomic)
        } catch {
            print("Failed to save progress: \(error.localizedDescription)")
        }
    }

    // MARK: - Progress Updates

    /// Mark a lesson as complete and save.
    func markLessonComplete(_ lessonId: String) {
        progress.markLessonComplete(lessonId)
        save()
    }

    /// Mark a section as complete and save.
    func markSectionComplete(lessonId: String, sectionId: String) {
        progress.markSectionComplete(lessonId: lessonId, sectionId: sectionId)
        save()
    }

    /// Record a quiz result and save.
    func recordQuizResult(lessonId: String, sectionId: String, result: QuizResult) {
        progress.recordQuizResult(lessonId: lessonId, sectionId: sectionId, result: result)
        save()
    }

    /// Update last accessed lesson and save.
    func updateLastAccessed(lessonId: String) {
        progress.updateLastAccessed(lessonId: lessonId)
        save()
    }

    /// Reset all progress.
    func reset() {
        progress.reset()
        save()
    }

    // MARK: - Queries

    /// Check if a section is complete.
    func isSectionComplete(lessonId: String, sectionId: String) -> Bool {
        progress.isSectionComplete(lessonId: lessonId, sectionId: sectionId)
    }

    /// Check if a lesson is complete.
    func isLessonComplete(_ lessonId: String) -> Bool {
        progress.isLessonComplete(lessonId)
    }

    /// Get lesson progress as a percentage.
    func lessonProgress(lessonId: String, totalSections: Int) -> Double {
        progress.lessonProgress(lessonId: lessonId, totalSections: totalSections)
    }

    /// Get overall progress as a percentage.
    func overallProgress(totalLessons: Int) -> Double {
        progress.overallProgress(totalLessons: totalLessons)
    }
}

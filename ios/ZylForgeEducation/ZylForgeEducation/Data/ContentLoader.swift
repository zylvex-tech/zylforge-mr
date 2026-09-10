import Foundation

// MARK: - Content Loader

/// Loads education content from the app bundle.
enum ContentLoader {

    /// Content loading error.
    enum ContentError: LocalizedError {
        case fileNotFound(String)
        case decodingFailed(String, Error)
        case invalidData(String)

        var errorDescription: String? {
            switch self {
            case .fileNotFound(let name):
                return "Content file not found: \(name)"
            case .decodingFailed(let name, let error):
                return "Failed to decode \(name): \(error.localizedDescription)"
            case .invalidData(let name):
                return "Invalid data in \(name)"
            }
        }
    }

    // MARK: - JSON Decoder

    private static let decoder: JSONDecoder = {
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        return decoder
    }()

    // MARK: - Bundle Content Directory

    /// URL of the content directory in the bundle.
    private static var contentURL: URL? {
        Bundle.main.url(forResource: "content", withExtension: nil)
        ?? Bundle.main.bundleURL.appendingPathComponent("content")
    }

    // MARK: - Individual Loaders

    /// Load the learning path from `path.json`.
    static func loadPath() throws -> LearningPath {
        try loadJSON(filename: "path", type: LearningPath.self)
    }

    /// Load all courses from `courses.json`.
    static func loadCourses() throws -> [Course] {
        try loadJSON(filename: "courses", type: [Course].self)
    }

    /// Load all modules from `modules.json`.
    static func loadModules() throws -> [Module] {
        try loadJSON(filename: "modules", type: [Module].self)
    }

    /// Load a single lesson by ID from `lessons/lesson-{id}.json`.
    static func loadLesson(id: String) throws -> Lesson {
        try loadJSON(filename: "lessons/\(id)", type: Lesson.self)
    }

    /// Load all lessons from the `lessons/` directory.
    static func loadAllLessons() throws -> [Lesson] {
        guard let contentDir = contentURL else {
            throw ContentError.fileNotFound("content directory")
        }

        let lessonsDir = contentDir.appendingPathComponent("lessons")
        let fileManager = FileManager.default

        guard fileManager.fileExists(atPath: lessonsDir.path) else {
            throw ContentError.fileNotFound("content/lessons")
        }

        let files = try fileManager.contentsOfDirectory(atPath: lessonsDir.path)
        let jsonFiles = files.filter { $0.hasSuffix(".json") }

        var lessons: [Lesson] = []
        for file in jsonFiles {
            let lessonURL = lessonsDir.appendingPathComponent(file)
            let data = try Data(contentsOf: lessonURL)
            let lesson = try decoder.decode(Lesson.self, from: data)
            lessons.append(lesson)
        }

        return lessons
    }

    /// Load assessments from `assessments.json`.
    static func loadAssessments() throws -> [Assessment] {
        try loadJSON(filename: "assessments", type: [Assessment].self)
    }

    /// Load competencies from `competencies.json`.
    static func loadCompetencies() throws -> [Competency] {
        try loadJSON(filename: "competencies", type: [Competency].self)
    }

    // MARK: - Combined Loader

    /// Load all content and assemble a ContentPackage.
    static func loadAll() throws -> ContentPackage {
        let path = try loadPath()
        let courses = try loadCourses()
        let modules = try loadModules()
        let lessons = try loadAllLessons()
        let assessments = try loadAssessments()
        let competencies = try loadCompetencies()

        return ContentPackage(
            schemaVersion: contentSchemaVersion,
            packageVersion: path.contentVersion,
            path: path,
            courses: courses,
            modules: modules,
            lessons: lessons,
            assessments: assessments,
            competencies: competencies
        )
    }

    // MARK: - Generic JSON Loader

    private static func loadJSON<T: Decodable>(filename: String, type: T.Type) throws -> T {
        guard let contentDir = contentURL else {
            throw ContentError.fileNotFound(filename)
        }

        let url = contentDir.appendingPathComponent("\(filename).json")

        guard FileManager.default.fileExists(atPath: url.path) else {
            throw ContentError.fileNotFound(filename)
        }

        do {
            let data = try Data(contentsOf: url)
            return try decoder.decode(T.self, from: data)
        } catch let error as DecodingError {
            throw ContentError.decodingFailed(filename, error)
        } catch {
            throw ContentError.invalidData(filename)
        }
    }
}

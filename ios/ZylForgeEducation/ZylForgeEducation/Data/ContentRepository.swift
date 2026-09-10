import Foundation

// MARK: - Content Repository

/// Cached content repository. Loads content once on first access.
@MainActor
final class ContentRepository: ObservableObject {

    /// Shared instance.
    static let shared = ContentRepository()

    /// The loaded content package.
    @Published private(set) var package: ContentPackage?

    /// Validation errors from the last load.
    @Published private(set) var validationErrors: [ValidationError] = []

    /// Loading state.
    @Published private(set) var isLoading = false

    /// Error from the last load attempt.
    @Published private(set) var loadError: Error?

    private var isLoaded = false

    private init() {}

    // MARK: - Loading

    /// Load content from the bundle. Only loads once.
    func loadIfNeeded() {
        guard !isLoaded else { return }
        isLoading = true
        loadError = nil

        do {
            let loaded = try ContentLoader.loadAll()
            let result = ContentValidator.validate(loaded)

            package = loaded
            validationErrors = result.errors
            isLoaded = true

            if !result.isValid {
                print("Content validation warnings: \(result.errors.count)")
                for error in result.errors {
                    print("  - \(error)")
                }
            }
        } catch {
            loadError = error
            print("Failed to load content: \(error.localizedDescription)")
        }

        isLoading = false
    }

    // MARK: - Accessors

    /// All learning paths.
    func allPaths() -> [LearningPath] {
        loadIfNeeded()
        guard let path = package?.path else { return [] }
        return [path]
    }

    /// Find a learning path by ID.
    func path(byId id: String) -> LearningPath? {
        loadIfNeeded()
        return package?.path.id == id ? package?.path : nil
    }

    /// All courses for a given path.
    func courses(forPath pathId: String) -> [Course] {
        loadIfNeeded()
        guard let path = package?.path, path.id == pathId else { return [] }
        let courseIDs = Set(path.courses)
        return package?.courses.filter { courseIDs.contains($0.id) } ?? []
    }

    /// Find a course by ID.
    func course(byId id: String) -> Course? {
        loadIfNeeded()
        return package?.courses.first { $0.id == id }
    }

    /// All modules for a given course.
    func modules(forCourse courseId: String) -> [Module] {
        loadIfNeeded()
        guard let course = package?.courses.first(where: { $0.id == courseId }) else { return [] }
        let moduleIDs = Set(course.modules)
        return package?.modules.filter { moduleIDs.contains($0.id) } ?? []
    }

    /// Find a module by ID.
    func module(byId id: String) -> Module? {
        loadIfNeeded()
        return package?.modules.first { $0.id == id }
    }

    /// All lessons for a given module.
    func lessons(forModule moduleId: String) -> [Lesson] {
        loadIfNeeded()
        guard let module = package?.modules.first(where: { $0.id == moduleId }) else { return [] }
        let lessonIDs = Set(module.lessons)
        return package?.lessons.filter { lessonIDs.contains($0.id) } ?? []
    }

    /// Find a lesson by ID.
    func lesson(byId id: String) -> Lesson? {
        loadIfNeeded()
        return package?.lessons.first { $0.id == id }
    }

    /// All assessments for a given course.
    func assessments(forCourse courseId: String) -> [Assessment] {
        loadIfNeeded()
        return package?.assessments.filter { $0.courseId == courseId } ?? []
    }

    /// All competencies for a given domain.
    func competencies(forDomain domain: String) -> [Competency] {
        loadIfNeeded()
        return package?.competencies.filter { $0.domain == domain } ?? []
    }
}

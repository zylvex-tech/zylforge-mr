import Foundation

// MARK: - Validation Result

/// Result of content validation.
struct ValidationResult {
    let isValid: Bool
    let errors: [ValidationError]

    static let valid = ValidationResult(isValid: true, errors: [])
}

/// A validation error with context.
struct ValidationError: CustomStringConvertible {
    let entity: String
    let id: String
    let message: String

    var description: String {
        "[\(entity):\(id)] \(message)"
    }
}

// MARK: - Content Validator

/// Validates content packages for integrity and consistency.
enum ContentValidator {

    // MARK: - Public API

    /// Validate a complete content package.
    static func validate(_ package: ContentPackage) -> ValidationResult {
        var errors: [ValidationError] = []

        // Collect all IDs for duplicate and reference checking
        var allIDs: Set<String> = []
        let pathIDs = Set([package.path.id])
        let courseIDs = Set(package.courses.map(\.id))
        let moduleIDs = Set(package.modules.map(\.id))
        let lessonIDs = Set(package.lessons.map(\.id))
        let assessmentIDs = Set(package.assessments.map(\.id))
        let competencyIDs = Set(package.competencies.map(\.id))

        allIDs = pathIDs.union(courseIDs).union(moduleIDs).union(lessonIDs).union(assessmentIDs).union(competencyIDs)

        // Check for duplicate IDs
        errors += validateNoDuplicateIDs(in: package)

        // Validate path
        errors += validatePath(package.path, courseIDs: courseIDs)

        // Validate courses
        for course in package.courses {
            errors += validateCourse(course, pathIDs: pathIDs, moduleIDs: moduleIDs)
        }

        // Validate modules
        for module in package.modules {
            errors += validateModule(module, courseIDs: courseIDs, lessonIDs: lessonIDs)
        }

        // Validate lessons
        for lesson in package.lessons {
            errors += validateLesson(lesson, moduleIDs: moduleIDs)
        }

        // Validate assessments
        for assessment in package.assessments {
            errors += validateAssessment(assessment, courseIDs: courseIDs)
        }

        // Validate competencies
        for competency in package.competencies {
            errors += validateCompetency(competency)
        }

        return ValidationResult(isValid: errors.isEmpty, errors: errors)
    }

    // MARK: - Duplicate ID Check

    private static func validateNoDuplicateIDs(in package: ContentPackage) -> [ValidationError] {
        var errors: [ValidationError] = []
        var seenIDs: Set<String> = []

        func checkID(_ id: String, entity: String) {
            if seenIDs.contains(id) {
                errors.append(ValidationError(
                    entity: entity,
                    id: id,
                    message: "Duplicate ID found"
                ))
            }
            seenIDs.insert(id)
        }

        checkID(package.path.id, entity: "LearningPath")
        for course in package.courses { checkID(course.id, entity: "Course") }
        for module in package.modules { checkID(module.id, entity: "Module") }
        for lesson in package.lessons { checkID(lesson.id, entity: "Lesson") }
        for assessment in package.assessments { checkID(assessment.id, entity: "Assessment") }
        for competency in package.competencies { checkID(competency.id, entity: "Competency") }

        return errors
    }

    // MARK: - Path Validation

    private static func validatePath(_ path: LearningPath, courseIDs: Set<String>) -> [ValidationError] {
        var errors: [ValidationError] = []

        if path.title.isEmpty {
            errors.append(ValidationError(entity: "LearningPath", id: path.id, message: "Title is empty"))
        }
        if path.description.isEmpty {
            errors.append(ValidationError(entity: "LearningPath", id: path.id, message: "Description is empty"))
        }
        if path.learningObjectives.isEmpty {
            errors.append(ValidationError(entity: "LearningPath", id: path.id, message: "No learning objectives"))
        }
        if path.courses.isEmpty {
            errors.append(ValidationError(entity: "LearningPath", id: path.id, message: "No courses"))
        }

        // Check course references
        for courseID in path.courses {
            if !courseIDs.contains(courseID) {
                errors.append(ValidationError(
                    entity: "LearningPath",
                    id: path.id,
                    message: "References non-existent course: \(courseID)"
                ))
            }
        }

        return errors
    }

    // MARK: - Course Validation

    private static func validateCourse(
        _ course: Course,
        pathIDs: Set<String>,
        moduleIDs: Set<String>
    ) -> [ValidationError] {
        var errors: [ValidationError] = []

        if course.title.isEmpty {
            errors.append(ValidationError(entity: "Course", id: course.id, message: "Title is empty"))
        }
        if course.description.isEmpty {
            errors.append(ValidationError(entity: "Course", id: course.id, message: "Description is empty"))
        }
        if course.learningObjectives.isEmpty {
            errors.append(ValidationError(entity: "Course", id: course.id, message: "No learning objectives"))
        }
        if course.modules.isEmpty {
            errors.append(ValidationError(entity: "Course", id: course.id, message: "No modules"))
        }

        // Check path reference
        if !pathIDs.contains(course.pathId) {
            errors.append(ValidationError(
                entity: "Course",
                id: course.id,
                message: "References non-existent path: \(course.pathId)"
            ))
        }

        // Check module references
        for moduleID in course.modules {
            if !moduleIDs.contains(moduleID) {
                errors.append(ValidationError(
                    entity: "Course",
                    id: course.id,
                    message: "References non-existent module: \(moduleID)"
                ))
            }
        }

        return errors
    }

    // MARK: - Module Validation

    private static func validateModule(
        _ module: Module,
        courseIDs: Set<String>,
        lessonIDs: Set<String>
    ) -> [ValidationError] {
        var errors: [ValidationError] = []

        if module.title.isEmpty {
            errors.append(ValidationError(entity: "Module", id: module.id, message: "Title is empty"))
        }
        if module.description.isEmpty {
            errors.append(ValidationError(entity: "Module", id: module.id, message: "Description is empty"))
        }
        if module.learningObjectives.isEmpty {
            errors.append(ValidationError(entity: "Module", id: module.id, message: "No learning objectives"))
        }
        if module.lessons.isEmpty {
            errors.append(ValidationError(entity: "Module", id: module.id, message: "No lessons"))
        }

        // Check course reference
        if !courseIDs.contains(module.courseId) {
            errors.append(ValidationError(
                entity: "Module",
                id: module.id,
                message: "References non-existent course: \(module.courseId)"
            ))
        }

        // Check lesson references
        for lessonID in module.lessons {
            if !lessonIDs.contains(lessonID) {
                errors.append(ValidationError(
                    entity: "Module",
                    id: module.id,
                    message: "References non-existent lesson: \(lessonID)"
                ))
            }
        }

        return errors
    }

    // MARK: - Lesson Validation

    private static func validateLesson(_ lesson: Lesson, moduleIDs: Set<String>) -> [ValidationError] {
        var errors: [ValidationError] = []

        if lesson.title.isEmpty {
            errors.append(ValidationError(entity: "Lesson", id: lesson.id, message: "Title is empty"))
        }
        if lesson.description.isEmpty {
            errors.append(ValidationError(entity: "Lesson", id: lesson.id, message: "Description is empty"))
        }
        if lesson.learningObjectives.isEmpty {
            errors.append(ValidationError(entity: "Lesson", id: lesson.id, message: "No learning objectives"))
        }
        if lesson.sections.isEmpty {
            errors.append(ValidationError(entity: "Lesson", id: lesson.id, message: "No sections"))
        }

        // Check module reference
        if !moduleIDs.contains(lesson.moduleId) {
            errors.append(ValidationError(
                entity: "Lesson",
                id: lesson.id,
                message: "References non-existent module: \(lesson.moduleId)"
            ))
        }

        // Validate sections have content
        for section in lesson.sections {
            switch section {
            case .text(let text):
                if text.content.isEmpty {
                    errors.append(ValidationError(
                        entity: "Lesson",
                        id: lesson.id,
                        message: "Text section '\(text.title)' has empty content"
                    ))
                }
            case .quiz(let quiz):
                if quiz.questions.isEmpty {
                    errors.append(ValidationError(
                        entity: "Lesson",
                        id: lesson.id,
                        message: "Quiz section '\(quiz.title)' has no questions"
                    ))
                }
            default:
                break
            }
        }

        return errors
    }

    // MARK: - Assessment Validation

    private static func validateAssessment(_ assessment: Assessment, courseIDs: Set<String>) -> [ValidationError] {
        var errors: [ValidationError] = []

        if assessment.title.isEmpty {
            errors.append(ValidationError(entity: "Assessment", id: assessment.id, message: "Title is empty"))
        }
        if assessment.description.isEmpty {
            errors.append(ValidationError(entity: "Assessment", id: assessment.id, message: "Description is empty"))
        }
        if assessment.passThreshold < 0 || assessment.passThreshold > 100 {
            errors.append(ValidationError(
                entity: "Assessment",
                id: assessment.id,
                message: "Pass threshold out of range (0-100): \(assessment.passThreshold)"
            ))
        }

        // Check course reference
        if !courseIDs.contains(assessment.courseId) {
            errors.append(ValidationError(
                entity: "Assessment",
                id: assessment.id,
                message: "References non-existent course: \(assessment.courseId)"
            ))
        }

        // Quiz type must have questions
        if assessment.type == .quiz && (assessment.questions?.isEmpty ?? true) {
            errors.append(ValidationError(
                entity: "Assessment",
                id: assessment.id,
                message: "Quiz assessment has no questions"
            ))
        }

        return errors
    }

    // MARK: - Competency Validation

    private static func validateCompetency(_ competency: Competency) -> [ValidationError] {
        var errors: [ValidationError] = []

        if competency.title.isEmpty {
            errors.append(ValidationError(entity: "Competency", id: competency.id, message: "Title is empty"))
        }
        if competency.description.isEmpty {
            errors.append(ValidationError(entity: "Competency", id: competency.id, message: "Description is empty"))
        }
        if competency.evidenceRequired < 1 {
            errors.append(ValidationError(
                entity: "Competency",
                id: competency.id,
                message: "Evidence required must be at least 1"
            ))
        }

        return errors
    }
}

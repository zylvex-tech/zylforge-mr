import XCTest
@testable import ZylForgeEducation

final class ContentValidatorTests: XCTestCase {

    // MARK: - Valid Package

    func testValidPackagePassesValidation() {
        let package = makeValidPackage()
        let result = ContentValidator.validate(package)

        XCTAssertTrue(result.isValid, "Valid package should pass validation. Errors: \(result.errors.map(\.message))")
        XCTAssertTrue(result.errors.isEmpty)
    }

    // MARK: - Duplicate IDs

    func testDuplicatePathIDsDetected() {
        var package = makeValidPackage()
        // Add a second path with the same ID
        let duplicatePath = LearningPath(
            id: package.path.id,
            contentVersion: "1.0.0",
            title: "Duplicate",
            description: "Dup",
            domain: "mechanical",
            level: .beginner,
            estimatedHours: 1,
            learningObjectives: [],
            courses: []
        )
        // We can't easily add a second path to ContentPackage since it has a single `path` field,
        // but we can test duplicate courses
        let dupCourse = Course(
            id: package.courses[0].id,
            contentVersion: "1.0.0",
            pathId: package.path.id,
            title: "Dup Course",
            description: "Dup",
            domain: "mechanical",
            level: .beginner,
            estimatedHours: 1,
            learningObjectives: [],
            modules: []
        )
        package = ContentPackage(
            packageVersion: package.packageVersion,
            path: package.path,
            courses: package.courses + [dupCourse],
            modules: package.modules,
            lessons: package.lessons,
            assessments: package.assessments,
            competencies: package.competencies
        )

        let result = ContentValidator.validate(package)

        XCTAssertFalse(result.isValid)
        XCTAssertTrue(result.errors.contains { $0.message.contains("Duplicate") || $0.message.contains("duplicate") })
    }

    // MARK: - Broken References

    func testBrokenCourseReferenceDetected() {
        let package = ContentPackage(
            packageVersion: "1.0.0",
            path: LearningPath(
                id: "path-1", contentVersion: "1.0.0", title: "P",
                description: "D", domain: "mechanical", level: .beginner,
                estimatedHours: 1, learningObjectives: [],
                courses: ["nonexistent-course"]
            ),
            courses: [],
            modules: [],
            lessons: [],
            assessments: [],
            competencies: []
        )

        let result = ContentValidator.validate(package)

        XCTAssertFalse(result.isValid)
        XCTAssertTrue(result.errors.contains { $0.message.contains("nonexistent") || $0.message.contains("missing") || $0.message.contains("not found") })
    }

    func testBrokenModuleReferenceDetected() {
        let package = ContentPackage(
            packageVersion: "1.0.0",
            path: LearningPath(
                id: "path-1", contentVersion: "1.0.0", title: "P",
                description: "D", domain: "mechanical", level: .beginner,
                estimatedHours: 1, learningObjectives: [], courses: ["course-1"]
            ),
            courses: [
                Course(
                    id: "course-1", contentVersion: "1.0.0", pathId: "path-1",
                    title: "C", description: "D", domain: "mechanical",
                    level: .beginner, estimatedHours: 1,
                    learningObjectives: [], modules: ["nonexistent-module"]
                ),
            ],
            modules: [],
            lessons: [],
            assessments: [],
            competencies: []
        )

        let result = ContentValidator.validate(package)

        XCTAssertFalse(result.isValid)
    }

    func testBrokenLessonReferenceDetected() {
        let package = ContentPackage(
            packageVersion: "1.0.0",
            path: LearningPath(
                id: "path-1", contentVersion: "1.0.0", title: "P",
                description: "D", domain: "mechanical", level: .beginner,
                estimatedHours: 1, learningObjectives: [], courses: ["course-1"]
            ),
            courses: [
                Course(
                    id: "course-1", contentVersion: "1.0.0", pathId: "path-1",
                    title: "C", description: "D", domain: "mechanical",
                    level: .beginner, estimatedHours: 1,
                    learningObjectives: [], modules: ["mod-1"]
                ),
            ],
            modules: [
                Module(
                    id: "mod-1", contentVersion: "1.0.0", courseId: "course-1",
                    title: "M", description: "D", domain: "mechanical",
                    level: .beginner, estimatedMinutes: 10,
                    learningObjectives: [], lessons: ["nonexistent-lesson"]
                ),
            ],
            lessons: [],
            assessments: [],
            competencies: []
        )

        let result = ContentValidator.validate(package)

        XCTAssertFalse(result.isValid)
    }

    // MARK: - Missing Fields

    func testEmptyTitleDetected() {
        var package = makeValidPackage()
        let badCourse = Course(
            id: "bad-course", contentVersion: "1.0.0", pathId: package.path.id,
            title: "", description: "D", domain: "mechanical",
            level: .beginner, estimatedHours: 1,
            learningObjectives: [], modules: []
        )
        package = ContentPackage(
            packageVersion: package.packageVersion,
            path: package.path,
            courses: package.courses + [badCourse],
            modules: package.modules,
            lessons: package.lessons,
            assessments: package.assessments,
            competencies: package.competencies
        )

        let result = ContentValidator.validate(package)

        XCTAssertFalse(result.isValid)
    }

    // MARK: - Helpers

    private func makeValidPackage() -> ContentPackage {
        ContentPackage(
            packageVersion: "1.0.0",
            path: LearningPath(
                id: "path-1", contentVersion: "1.0.0", title: "Path",
                description: "Desc", domain: "mechanical", level: .beginner,
                estimatedHours: 10, learningObjectives: ["Obj 1"],
                courses: ["course-1"]
            ),
            courses: [
                Course(
                    id: "course-1", contentVersion: "1.0.0", pathId: "path-1",
                    title: "Course", description: "Desc", domain: "mechanical",
                    level: .beginner, estimatedHours: 5,
                    learningObjectives: ["Obj 1"], modules: ["mod-1"]
                ),
            ],
            modules: [
                Module(
                    id: "mod-1", contentVersion: "1.0.0", courseId: "course-1",
                    title: "Module", description: "Desc", domain: "mechanical",
                    level: .beginner, estimatedMinutes: 30,
                    learningObjectives: ["Obj 1"], lessons: ["lesson-1"]
                ),
            ],
            lessons: [
                Lesson(
                    id: "lesson-1", contentVersion: "1.0.0", moduleId: "mod-1",
                    title: "Lesson", description: "Desc", domain: "mechanical",
                    level: .beginner, estimatedMinutes: 15,
                    learningObjectives: ["Obj 1"],
                    sections: [.text(Section.Text(id: "s1", title: "S", content: "C"))]
                ),
            ],
            assessments: [],
            competencies: []
        )
    }
}

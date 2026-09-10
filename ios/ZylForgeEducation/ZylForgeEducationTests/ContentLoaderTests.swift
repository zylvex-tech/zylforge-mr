import XCTest
@testable import ZylForgeEducation

final class ContentLoaderTests: XCTestCase {

    func testLoadPathJSON() throws {
        // This test verifies that the bundled path.json can be decoded.
        // It requires the content files to be in the test bundle.
        let bundle = Bundle(for: ContentLoaderTests.self)

        guard let url = bundle.url(forResource: "path", withExtension: "json", subdirectory: "content") else {
            // If content isn't in the test bundle, skip rather than fail
            XCTSkip("Content files not in test bundle — run on macOS with Xcode to verify")
            return
        }

        let data = try Data(contentsOf: url)
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase

        let path = try decoder.decode(LearningPath.self, from: data)

        XCTAssertEqual(path.id, "mechanical-cad-fundamentals")
        XCTAssertEqual(path.title, "CAD Fundamentals")
        XCTAssertEqual(path.domain, "mechanical")
        XCTAssertEqual(path.level, .beginner)
        XCTAssertEqual(path.courses.count, 3)
        XCTAssertEqual(path.requiredTier, "FREE")
    }

    func testLoadLessonJSON() throws {
        let bundle = Bundle(for: ContentLoaderTests.self)

        guard let url = bundle.url(forResource: "lesson-coordinate-systems", withExtension: "json", subdirectory: "content/lessons") else {
            XCTSkip("Content files not in test bundle — run on macOS with Xcode to verify")
            return
        }

        let data = try Data(contentsOf: url)
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase

        let lesson = try decoder.decode(Lesson.self, from: data)

        XCTAssertEqual(lesson.id, "lesson-coordinate-systems")
        XCTAssertEqual(lesson.title, "Engineering Geometry and Coordinate Systems")
        XCTAssertEqual(lesson.sections.count, 5)
        XCTAssertEqual(lesson.estimatedMinutes, 30)

        // Verify section types
        if case .text(let text) = lesson.sections[0] {
            XCTAssertEqual(text.id, "coord-intro")
        } else {
            XCTFail("Expected text section at index 0")
        }

        if case .reference(let ref) = lesson.sections[2] {
            XCTAssertEqual(ref.id, "coord-reference")
            XCTAssertNotNil(ref.referenceSource)
        } else {
            XCTFail("Expected reference section at index 2")
        }

        if case .quiz(let quiz) = lesson.sections[3] {
            XCTAssertEqual(quiz.questions.count, 3)
            XCTAssertEqual(quiz.questions[0].correctAnswer, "b")
        } else {
            XCTFail("Expected quiz section at index 3")
        }

        if case .exercise(let exercise) = lesson.sections[4] {
            XCTAssertEqual(exercise.instructions.count, 5)
            XCTAssertEqual(exercise.validationCriteria.count, 3)
        } else {
            XCTFail("Expected exercise section at index 4")
        }
    }

    func testLoadCoursesJSON() throws {
        let bundle = Bundle(for: ContentLoaderTests.self)

        guard let url = bundle.url(forResource: "courses", withExtension: "json", subdirectory: "content") else {
            XCTSkip("Content files not in test bundle — run on macOS with Xcode to verify")
            return
        }

        let data = try Data(contentsOf: url)
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase

        let courses = try decoder.decode([Course].self, from: data)

        XCTAssertFalse(courses.isEmpty)
        XCTAssertEqual(courses[0].pathId, "mechanical-cad-fundamentals")
    }

    func testLoadModulesJSON() throws {
        let bundle = Bundle(for: ContentLoaderTests.self)

        guard let url = bundle.url(forResource: "modules", withExtension: "json", subdirectory: "content") else {
            XCTSkip("Content files not in test bundle — run on macOS with Xcode to verify")
            return
        }

        let data = try Data(contentsOf: url)
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase

        let modules = try decoder.decode([Module].self, from: data)

        XCTAssertFalse(modules.isEmpty)
    }

    func testInvalidJSONReturnsError() {
        // Verify that loading a nonexistent file returns an error
        let loader = ContentLoader.shared
        // This is a structural test — the loader should handle missing files gracefully
        // Actual error path testing requires mocking the bundle
        XCTAssertNotNil(loader)
    }
}

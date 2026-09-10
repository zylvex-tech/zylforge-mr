import XCTest
@testable import ZylForgeEducation

@MainActor
final class ProgressTrackerTests: XCTestCase {

    private var tracker: ProgressTracker!

    override func setUp() {
        super.setUp()
        tracker = ProgressTracker()
    }

    override func tearDown() {
        tracker = nil
        super.tearDown()
    }

    // MARK: - Section Completion

    func testMarkSectionComplete() {
        XCTAssertFalse(tracker.isSectionComplete(lessonId: "l1", sectionId: "s1"))

        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")

        XCTAssertTrue(tracker.isSectionComplete(lessonId: "l1", sectionId: "s1"))
        XCTAssertFalse(tracker.isSectionComplete(lessonId: "l1", sectionId: "s2"))
        XCTAssertFalse(tracker.isSectionComplete(lessonId: "l2", sectionId: "s1"))
    }

    func testMarkMultipleSectionsComplete() {
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s2")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s3")

        XCTAssertTrue(tracker.isSectionComplete(lessonId: "l1", sectionId: "s1"))
        XCTAssertTrue(tracker.isSectionComplete(lessonId: "l1", sectionId: "s2"))
        XCTAssertTrue(tracker.isSectionComplete(lessonId: "l1", sectionId: "s3"))
        XCTAssertEqual(tracker.completedSections.count, 3)
    }

    // MARK: - Lesson Completion

    func testMarkLessonComplete() {
        XCTAssertFalse(tracker.isLessonComplete("l1"))

        tracker.markLessonComplete("l1")

        XCTAssertTrue(tracker.isLessonComplete("l1"))
        XCTAssertFalse(tracker.isLessonComplete("l2"))
    }

    // MARK: - Progress Calculation

    func testLessonProgress() {
        // No sections complete
        XCTAssertEqual(tracker.lessonProgress(lessonId: "l1", totalSections: 4), 0.0)

        // 1 of 4 complete
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")
        XCTAssertEqual(tracker.lessonProgress(lessonId: "l1", totalSections: 4), 0.25)

        // 2 of 4 complete
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s2")
        XCTAssertEqual(tracker.lessonProgress(lessonId: "l1", totalSections: 4), 0.5)

        // All complete
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s3")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s4")
        XCTAssertEqual(tracker.lessonProgress(lessonId: "l1", totalSections: 4), 1.0)
    }

    func testLessonProgressZeroSections() {
        XCTAssertEqual(tracker.lessonProgress(lessonId: "l1", totalSections: 0), 0.0)
    }

    func testOverallProgress() {
        XCTAssertEqual(tracker.overallProgress(totalLessons: 5), 0.0)

        tracker.markLessonComplete("l1")
        XCTAssertEqual(tracker.overallProgress(totalLessons: 5), 0.2)

        tracker.markLessonComplete("l2")
        XCTAssertEqual(tracker.overallProgress(totalLessons: 5), 0.4)

        tracker.markLessonComplete("l3")
        tracker.markLessonComplete("l4")
        tracker.markLessonComplete("l5")
        XCTAssertEqual(tracker.overallProgress(totalLessons: 5), 1.0)
    }

    func testOverallProgressZeroLessons() {
        XCTAssertEqual(tracker.overallProgress(totalLessons: 0), 0.0)
    }

    // MARK: - Quiz Results

    func testRecordQuizResult() {
        let result = QuizResult(
            lessonId: "l1",
            sectionId: "quiz-1",
            totalQuestions: 3,
            correctAnswers: 2,
            answers: ["q1": "a", "q2": "b", "q3": "c"]
        )

        tracker.recordQuizResult(lessonId: "l1", sectionId: "quiz-1", result: result)

        let stored = tracker.quizResults["l1:quiz-1"]
        XCTAssertNotNil(stored)
        XCTAssertEqual(stored?.correctAnswers, 2)
        XCTAssertEqual(stored?.totalQuestions, 3)
        XCTAssertEqual(stored?.score, 2.0 / 3.0, accuracy: 0.001)
    }

    // MARK: - Last Accessed

    func testLastAccessedUpdated() {
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")

        XCTAssertEqual(tracker.lastAccessedLessonId, "l1")
        XCTAssertNotNil(tracker.lastAccessedTimestamp)
    }

    func testUpdateLastAccessed() {
        tracker.updateLastAccessed(lessonId: "lesson-abc")

        XCTAssertEqual(tracker.lastAccessedLessonId, "lesson-abc")
        XCTAssertNotNil(tracker.lastAccessedTimestamp)
    }

    // MARK: - Reset

    func testResetClearsAll() {
        tracker.markLessonComplete("l1")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")
        tracker.markLessonComplete("l2")

        let result = QuizResult(
            lessonId: "l1", sectionId: "quiz-1",
            totalQuestions: 1, correctAnswers: 1, answers: [:]
        )
        tracker.recordQuizResult(lessonId: "l1", sectionId: "quiz-1", result: result)

        tracker.reset()

        XCTAssertTrue(tracker.completedLessons.isEmpty)
        XCTAssertTrue(tracker.completedSections.isEmpty)
        XCTAssertTrue(tracker.quizResults.isEmpty)
        XCTAssertNil(tracker.lastAccessedLessonId)
        XCTAssertNil(tracker.lastAccessedTimestamp)
    }

    // MARK: - Codable Round-Trip

    func testCodableRoundTrip() throws {
        tracker.markLessonComplete("l1")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s1")
        tracker.markSectionComplete(lessonId: "l1", sectionId: "s2")
        tracker.updateLastAccessed(lessonId: "l1")

        let encoder = JSONEncoder()
        encoder.keyEncodingStrategy = .convertToSnakeCase
        let data = try encoder.encode(tracker)

        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        let decoded = try decoder.decode(ProgressTracker.self, from: data)

        // Give the DispatchQueue.main.async in init(from:) time to execute
        let expectation = XCTestExpectation(description: "Decoded properties set")
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
            XCTAssertTrue(decoded.isLessonComplete("l1"))
            XCTAssertTrue(decoded.isSectionComplete(lessonId: "l1", sectionId: "s1"))
            XCTAssertTrue(decoded.isSectionComplete(lessonId: "l1", sectionId: "s2"))
            XCTAssertEqual(decoded.lastAccessedLessonId, "l1")
            expectation.fulfill()
        }
        wait(for: [expectation], timeout: 1.0)
    }
}

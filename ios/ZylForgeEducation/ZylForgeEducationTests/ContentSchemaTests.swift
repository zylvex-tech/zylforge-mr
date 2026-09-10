import XCTest
@testable import ZylForgeEducation

final class ContentSchemaTests: XCTestCase {

    // MARK: - LearningPath Codable

    func testLearningPathRoundTrip() throws {
        let path = LearningPath(
            id: "test-path",
            contentVersion: "1.0.0",
            title: "Test Path",
            description: "A test learning path",
            domain: "mechanical",
            level: .beginner,
            estimatedHours: 10,
            learningObjectives: ["Objective 1"],
            courses: ["course-1"],
            requiredTier: "FREE",
            classification: .conceptual,
            reviewStatus: .published
        )

        let data = try JSONEncoder().encode(path)
        let decoded = try JSONDecoder().decode(LearningPath.self, from: data)

        XCTAssertEqual(decoded.id, "test-path")
        XCTAssertEqual(decoded.title, "Test Path")
        XCTAssertEqual(decoded.level, .beginner)
        XCTAssertEqual(decoded.courses.count, 1)
        XCTAssertEqual(decoded.classification, .conceptual)
    }

    // MARK: - Course Codable

    func testCourseRoundTrip() throws {
        let course = Course(
            id: "test-course",
            contentVersion: "1.0.0",
            pathId: "test-path",
            title: "Test Course",
            description: "A test course",
            domain: "mechanical",
            level: .intermediate,
            estimatedHours: 5,
            learningObjectives: ["Obj 1"],
            modules: ["mod-1", "mod-2"]
        )

        let data = try JSONEncoder().encode(course)
        let decoded = try JSONDecoder().decode(Course.self, from: data)

        XCTAssertEqual(decoded.id, "test-course")
        XCTAssertEqual(decoded.pathId, "test-path")
        XCTAssertEqual(decoded.modules.count, 2)
    }

    // MARK: - Module Codable

    func testModuleRoundTrip() throws {
        let module = Module(
            id: "test-module",
            contentVersion: "1.0.0",
            courseId: "test-course",
            title: "Test Module",
            description: "A test module",
            domain: "mechanical",
            level: .beginner,
            estimatedMinutes: 30,
            learningObjectives: ["Obj 1"],
            lessons: ["lesson-1"],
            skillFocus: ["CAD Operations"]
        )

        let data = try JSONEncoder().encode(module)
        let decoded = try JSONDecoder().decode(Module.self, from: data)

        XCTAssertEqual(decoded.id, "test-module")
        XCTAssertEqual(decoded.skillFocus.count, 1)
    }

    // MARK: - Lesson Codable

    func testLessonRoundTrip() throws {
        let lesson = Lesson(
            id: "test-lesson",
            contentVersion: "1.0.0",
            moduleId: "test-module",
            title: "Test Lesson",
            description: "A test lesson",
            domain: "mechanical",
            level: .beginner,
            estimatedMinutes: 15,
            learningObjectives: ["Obj 1"],
            sections: [
                .text(Section.Text(id: "s1", title: "Intro", content: "Hello")),
                .quiz(Section.Quiz(id: "s2", title: "Quiz", questions: [])),
            ]
        )

        let data = try JSONEncoder().encode(lesson)
        let decoded = try JSONDecoder().decode(Lesson.self, from: data)

        XCTAssertEqual(decoded.id, "test-lesson")
        XCTAssertEqual(decoded.sections.count, 2)

        if case .text(let text) = decoded.sections[0] {
            XCTAssertEqual(text.content, "Hello")
        } else {
            XCTFail("Expected text section")
        }

        if case .quiz(let quiz) = decoded.sections[1] {
            XCTAssertEqual(quiz.questions.count, 0)
        } else {
            XCTFail("Expected quiz section")
        }
    }

    // MARK: - Section Types Codable

    func testAllSectionTypesRoundTrip() throws {
        let sections: [Section] = [
            .text(Section.Text(id: "t1", title: "Text", content: "Content")),
            .reference(Section.Reference(id: "r1", title: "Ref", content: "Table", referenceSource: "ISO")),
            .demonstration(Section.Demonstration(
                id: "d1", title: "Demo", description: "desc",
                operationName: "Box", classification: .threeJsGeometryPreview
            )),
            .exercise(Section.Exercise(
                id: "e1", title: "Ex", description: "desc",
                instructions: ["Step 1"], validationCriteria: ["Check 1"]
            )),
            .quiz(Section.Quiz(id: "q1", title: "Quiz", questions: [
                Question(id: "q1", text: "Q?", type: .multipleChoice,
                         options: [QuestionOption(id: "a", text: "A")],
                         correctAnswer: "a", explanation: "Because", points: 1),
            ])),
        ]

        let data = try JSONEncoder().encode(sections)
        let decoded = try JSONDecoder().decode([Section].self, from: data)

        XCTAssertEqual(decoded.count, 5)

        // Verify text
        if case .text(let t) = decoded[0] {
            XCTAssertEqual(t.content, "Content")
        } else { XCTFail("Expected text") }

        // Verify reference
        if case .reference(let r) = decoded[1] {
            XCTAssertEqual(r.referenceSource, "ISO")
        } else { XCTFail("Expected reference") }

        // Verify demonstration
        if case .demonstration(let d) = decoded[2] {
            XCTAssertEqual(d.operationName, "Box")
            XCTAssertEqual(d.classification, .threeJsGeometryPreview)
        } else { XCTFail("Expected demonstration") }

        // Verify exercise
        if case .exercise(let e) = decoded[3] {
            XCTAssertEqual(e.instructions.count, 1)
        } else { XCTFail("Expected exercise") }

        // Verify quiz
        if case .quiz(let q) = decoded[4] {
            XCTAssertEqual(q.questions.count, 1)
            XCTAssertEqual(q.questions[0].correctAnswer, "a")
        } else { XCTFail("Expected quiz") }
    }

    // MARK: - Question Codable

    func testQuestionRoundTrip() throws {
        let question = Question(
            id: "q1",
            text: "What is 2+2?",
            type: .multipleChoice,
            options: [
                QuestionOption(id: "a", text: "3"),
                QuestionOption(id: "b", text: "4"),
            ],
            correctAnswer: "b",
            explanation: "Basic math",
            points: 2
        )

        let data = try JSONEncoder().encode(question)
        let decoded = try JSONDecoder().decode(Question.self, from: data)

        XCTAssertEqual(decoded.id, "q1")
        XCTAssertEqual(decoded.options?.count, 2)
        XCTAssertEqual(decoded.correctAnswer, "b")
        XCTAssertEqual(decoded.points, 2)
    }

    // MARK: - Assessment Codable

    func testAssessmentRoundTrip() throws {
        let assessment = Assessment(
            id: "assess-1",
            contentVersion: "1.0.0",
            courseId: "course-1",
            title: "Test Assessment",
            description: "desc",
            type: .quiz,
            passThreshold: 70,
            questions: [],
            gradingMethod: .automatic
        )

        let data = try JSONEncoder().encode(assessment)
        let decoded = try JSONDecoder().decode(Assessment.self, from: data)

        XCTAssertEqual(decoded.id, "assess-1")
        XCTAssertEqual(decoded.passThreshold, 70)
        XCTAssertEqual(decoded.type, .quiz)
    }

    // MARK: - Competency Codable

    func testCompetencyRoundTrip() throws {
        let competency = Competency(
            id: "comp-1",
            title: "Parametric Modelling",
            description: "Can model parametric parts",
            domain: "mechanical",
            level: .foundational,
            evidenceRequired: 2
        )

        let data = try JSONEncoder().encode(competency)
        let decoded = try JSONDecoder().decode(Competency.self, from: data)

        XCTAssertEqual(decoded.id, "comp-1")
        XCTAssertEqual(decoded.level, .foundational)
        XCTAssertEqual(decoded.evidenceRequired, 2)
    }

    // MARK: - ContentPackage Codable

    func testContentPackageRoundTrip() throws {
        let pkg = ContentPackage(
            packageVersion: "1.0.0",
            path: LearningPath(
                id: "p1", contentVersion: "1.0.0", title: "P",
                description: "D", domain: "mechanical", level: .beginner,
                estimatedHours: 1, learningObjectives: [], courses: []
            ),
            courses: [],
            modules: [],
            lessons: [],
            assessments: [],
            competencies: []
        )

        let data = try JSONEncoder().encode(pkg)
        let decoded = try JSONDecoder().decode(ContentPackage.self, from: data)

        XCTAssertEqual(decoded.packageVersion, "1.0.0")
        XCTAssertEqual(decoded.path.id, "p1")
    }
}

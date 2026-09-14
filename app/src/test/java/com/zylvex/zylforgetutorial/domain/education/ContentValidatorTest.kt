package com.zylvex.zylforgetutorial.domain.education

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Unit tests for ContentValidator.
 *
 * These tests verify that the validator correctly identifies structural errors
 * in content packages. All tests use in-memory data (no file I/O, no Android dependencies).
 */
class ContentValidatorTest {

    // ── Helpers ──────────────────────────────────────────────────────────

    private fun validPath() = LearningPath(
        id = "path-1",
        contentVersion = "1.0.0",
        title = "CAD Fundamentals",
        description = "Foundation course",
        domain = "Mechanical",
        level = ContentLevel.BEGINNER,
        estimatedHours = 40,
        learningObjectives = listOf("Understand CAD"),
        courses = listOf("course-1"),
    )

    private fun validCourse() = Course(
        id = "course-1",
        contentVersion = "1.0.0",
        pathId = "path-1",
        title = "Foundations",
        description = "CAD foundations",
        domain = "Mechanical",
        level = ContentLevel.BEGINNER,
        estimatedHours = 10,
        learningObjectives = listOf("Learn basics"),
        modules = listOf("module-1"),
    )

    private fun validModule() = Module(
        id = "module-1",
        contentVersion = "1.0.0",
        courseId = "course-1",
        title = "Coordinate Systems",
        description = "Understanding coordinates",
        domain = "Mechanical",
        level = ContentLevel.BEGINNER,
        estimatedMinutes = 60,
        learningObjectives = listOf("Understand coordinates"),
        lessons = listOf("lesson-1"),
    )

    private fun validLesson() = Lesson(
        id = "lesson-1",
        contentVersion = "1.0.0",
        moduleId = "module-1",
        title = "Introduction to Coordinates",
        description = "Learn coordinate basics",
        domain = "Mechanical",
        level = ContentLevel.BEGINNER,
        estimatedMinutes = 30,
        learningObjectives = listOf("Understand XY plane"),
        sections = listOf(
            Section.Text(
                id = "section-1",
                title = "Overview",
                content = "Coordinates are...",
            ),
            Section.Quiz(
                id = "section-2",
                title = "Check",
                questions = listOf(
                    Question(
                        id = "q-1",
                        text = "What is a coordinate?",
                        type = QuestionType.MULTIPLE_CHOICE,
                        options = listOf(
                            QuestionOption("opt-a", "A point"),
                            QuestionOption("opt-b", "A line"),
                        ),
                        correctAnswer = "opt-a",
                        explanation = "A coordinate defines a point.",
                        points = 1,
                    ),
                ),
            ),
        ),
    )

    private fun validAssessment() = Assessment(
        id = "assess-1",
        contentVersion = "1.0.0",
        courseId = "course-1",
        title = "Foundations Quiz",
        description = "Test your knowledge",
        type = AssessmentType.QUIZ,
        passThreshold = 70,
        questions = listOf(
            Question(
                id = "aq-1",
                text = "What is CAD?",
                type = QuestionType.MULTIPLE_CHOICE,
                options = listOf(
                    QuestionOption("a", "Computer-Aided Design"),
                    QuestionOption("b", "Computer And Design"),
                ),
                correctAnswer = "a",
                explanation = "CAD = Computer-Aided Design.",
                points = 1,
            ),
        ),
    )

    private fun validCompetency() = Competency(
        id = "comp-1",
        title = "Coordinate Literacy",
        description = "Can interpret coordinates",
        domain = "Mechanical",
        level = CompetencyLevel.FOUNDATIONAL,
        evidenceRequired = 1,
    )

    private fun validPackage() = ContentPackage(
        packageVersion = "1.0.0",
        path = validPath(),
        courses = listOf(validCourse()),
        modules = listOf(validModule()),
        lessons = listOf(validLesson()),
        assessments = listOf(validAssessment()),
        competencies = listOf(validCompetency()),
    )

    // ── Test 1: Valid package produces no errors ─────────────────────────

    @Test
    fun `valid package produces no errors`() {
        val errors = ContentValidator.validate(validPackage())
        assertTrue("Expected no errors but got: $errors", errors.isEmpty())
    }

    // ── Test 2: Duplicate lesson ID detected ─────────────────────────────

    @Test
    fun `duplicate lesson ID detected`() {
        val lesson1 = validLesson().copy(id = "lesson-dup")
        val lesson2 = validLesson().copy(id = "lesson-dup", title = "Other lesson")
        val module = validModule().copy(lessons = listOf("lesson-dup"))
        val pkg = validPackage().copy(
            modules = listOf(module),
            lessons = listOf(lesson1, lesson2),
        )
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any { it.message.contains("Duplicate ID") && it.id == "lesson-dup" })
    }

    // ── Test 3: Course references non-existent path detected ─────────────

    @Test
    fun `course references non-existent path detected`() {
        val course = validCourse().copy(pathId = "nonexistent-path")
        val pkg = validPackage().copy(courses = listOf(course))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.entity == "Course" && it.field == "pathId" && it.message.contains("nonexistent-path")
        })
    }

    // ── Test 4: Module references non-existent course detected ───────────

    @Test
    fun `module references non-existent course detected`() {
        val module = validModule().copy(courseId = "ghost-course")
        val pkg = validPackage().copy(modules = listOf(module))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.entity == "Module" && it.field == "courseId" && it.message.contains("ghost-course")
        })
    }

    // ── Test 5: Blank title rejected ─────────────────────────────────────

    @Test
    fun `blank title rejected`() {
        val path = validPath().copy(title = "   ")
        val pkg = validPackage().copy(path = path)
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.entity == "LearningPath" && it.field == "title" && it.message.contains("blank")
        })
    }

    // ── Test 6: Unknown operation name rejected ──────────────────────────

    @Test
    fun `unknown operation name rejected`() {
        val demo = Section.Demonstration(
            id = "demo-bad",
            title = "Bad Op",
            description = "Does not exist",
            operationName = "BananaSplit",
            classification = ContentClassification.EDUCATIONAL_VISUALIZATION,
        )
        val lesson = validLesson().copy(sections = listOf(demo))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.message.contains("Unknown operation") && it.message.contains("BananaSplit")
        })
    }

    // ── Test 7: Classification mismatch is now a warning, not an error ─────

    @Test
    fun `classification mismatch is logged as warning but does not reject`() {
        val demo = Section.Demonstration(
            id = "demo-class",
            title = "Extrude Demo",
            description = "Extrude test",
            operationName = "Extrude",
            classification = ContentClassification.EDUCATIONAL_VISUALIZATION, // different from expected, but now accepted
        )
        val lesson = validLesson().copy(sections = listOf(demo))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        // Classification mismatch is now a warning only — no validation error
        assertTrue(errors.none { it.field == "classification" })
    }

    // ── Test 8: Multiple choice question with missing correct option ─────

    @Test
    fun `multiple choice question with missing correct option rejected`() {
        val question = Question(
            id = "q-bad",
            text = "Pick one",
            type = QuestionType.MULTIPLE_CHOICE,
            options = listOf(
                QuestionOption("a", "Alpha"),
                QuestionOption("b", "Beta"),
            ),
            correctAnswer = "z", // not in options
            explanation = "Should be a.",
            points = 1,
        )
        val quiz = Section.Quiz(id = "quiz-bad", title = "Quiz", questions = listOf(question))
        val lesson = validLesson().copy(sections = listOf(quiz))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.message.contains("not found in options")
        })
    }

    // ── Test 9: Unsupported schema version rejected ──────────────────────

    @Test
    fun `unsupported schema version rejected`() {
        val pkg = validPackage().copy(schemaVersion = 99)
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.entity == "ContentPackage" && it.field == "schemaVersion" && it.message.contains("99")
        })
    }

    // ── Test 10: Numeric question with non-numeric answer rejected ───────

    @Test
    fun `numeric question with non-numeric answer rejected`() {
        val question = Question(
            id = "q-num",
            text = "What is 2+2?",
            type = QuestionType.NUMERIC,
            correctAnswer = "fish", // not a number
            explanation = "It's 4.",
            points = 1,
        )
        val quiz = Section.Quiz(id = "quiz-num", title = "Quiz", questions = listOf(question))
        val lesson = validLesson().copy(sections = listOf(quiz))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.message.contains("Numeric question requires numeric answer")
        })
    }

    // ── Test 11: Lesson with empty sections rejected ─────────────────────

    @Test
    fun `lesson with empty sections rejected`() {
        val lesson = validLesson().copy(sections = emptyList())
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.entity == "Lesson" && it.field == "sections" && it.message.contains("At least one section")
        })
    }

    // ── Test 12: Demonstration with correct classification accepted ──────

    @Test
    fun `demonstration with correct classification accepted`() {
        val demoGeom = Section.Demonstration(
            id = "demo-geom",
            title = "Box Demo",
            description = "Make a box",
            operationName = "Box",
            classification = ContentClassification.THREE_JS_GEOMETRY_PREVIEW,
        )
        val demoSim = Section.Demonstration(
            id = "demo-sim",
            title = "Fillet Demo",
            description = "Fillet edges",
            operationName = "Fillet",
            classification = ContentClassification.EDUCATIONAL_VISUALIZATION,
        )
        val lesson = validLesson().copy(sections = listOf(demoGeom, demoSim))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        val classificationErrors = errors.filter { it.field == "classification" }
        assertTrue("Expected no classification errors but got: $classificationErrors", classificationErrors.isEmpty())
    }

    // ── Test 13: True/false question validation ──────────────────────────

    @Test
    fun `true false question with invalid answer rejected`() {
        val question = Question(
            id = "q-tf",
            text = "Is CAD useful?",
            type = QuestionType.TRUE_FALSE,
            correctAnswer = "maybe", // invalid
            explanation = "Yes, it is.",
            points = 1,
        )
        val quiz = Section.Quiz(id = "quiz-tf", title = "Quiz", questions = listOf(question))
        val lesson = validLesson().copy(sections = listOf(quiz))
        val pkg = validPackage().copy(lessons = listOf(lesson))
        val errors = ContentValidator.validate(pkg)
        assertTrue(errors.any {
            it.message.contains("True/false answer must be")
        })
    }
}

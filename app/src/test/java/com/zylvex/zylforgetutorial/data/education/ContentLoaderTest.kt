package com.zylvex.zylforgetutorial.data.education

import com.zylvex.zylforgetutorial.domain.education.*
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test

/**
 * Unit tests for ContentParsing and JSON extension helpers.
 *
 * Tests JSON parsing directly using JSONObject, without Android Context.
 * ContentLoader.loadBundledPackage() requires Android Context (instrumentation test).
 */
class ContentLoaderTest {

    // ── JSON extension helpers ──────────────────────────────────────────

    @Test
    fun `optStringList returns empty list for missing key`() {
        val json = JSONObject("""{"other": "value"}""")
        assertTrue(json.optStringList("items").isEmpty())
    }

    @Test
    fun `optStringList parses array correctly`() {
        val json = JSONObject("""{"items": ["a", "b", "c"]}""")
        assertEquals(listOf("a", "b", "c"), json.optStringList("items"))
    }

    @Test
    fun `optNullableString returns null for missing key`() {
        val json = JSONObject("""{"other": "value"}""")
        assertNull(json.optNullableString("name"))
    }

    @Test
    fun `optNullableString returns null for null JSON value`() {
        val json = JSONObject("""{"name": null}""")
        assertNull(json.optNullableString("name"))
    }

    @Test
    fun `optNullableString returns value when present`() {
        val json = JSONObject("""{"name": "hello"}""")
        assertEquals("hello", json.optNullableString("name"))
    }

    @Test
    fun `optNullableDouble returns null for missing key`() {
        val json = JSONObject("""{"other": 1.0}""")
        assertNull(json.optNullableDouble("tolerance"))
    }

    @Test
    fun `optNullableDouble returns value when present`() {
        val json = JSONObject("""{"tolerance": 0.01}""")
        assertEquals(0.01, json.optNullableDouble("tolerance")!!, 0.001)
    }

    @Test
    fun `optEnum returns default for missing key`() {
        val json = JSONObject("""{"other": "value"}""")
        assertEquals(ContentClassification.CONCEPTUAL, json.optEnum("classification", ContentClassification.CONCEPTUAL))
    }

    @Test
    fun `optEnum returns parsed value when present`() {
        val json = JSONObject("""{"classification": "THREE_JS_GEOMETRY_PREVIEW"}""")
        assertEquals(ContentClassification.THREE_JS_GEOMETRY_PREVIEW, json.optEnum("classification", ContentClassification.CONCEPTUAL))
    }

    @Test
    fun `optEnum returns default for invalid value`() {
        val json = JSONObject("""{"classification": "INVALID"}""")
        assertEquals(ContentClassification.CONCEPTUAL, json.optEnum("classification", ContentClassification.CONCEPTUAL))
    }

    // ── Parsing: LearningPath ───────────────────────────────────────────

    @Test
    fun `parseLearningPath parses minimal JSON`() {
        val json = JSONObject("""
        {
            "id": "path-1",
            "title": "CAD Fundamentals",
            "description": "Foundation course",
            "domain": "Mechanical",
            "level": "BEGINNER",
            "estimatedHours": 40,
            "learningObjectives": ["Understand CAD"],
            "courses": ["course-1"]
        }
        """)
        val path = ContentParsing.parseLearningPath(json)

        assertEquals("path-1", path.id)
        assertEquals("CAD Fundamentals", path.title)
        assertEquals("Mechanical", path.domain)
        assertEquals(ContentLevel.BEGINNER, path.level)
        assertEquals(40, path.estimatedHours)
        assertEquals(listOf("Understand CAD"), path.learningObjectives)
        assertEquals(listOf("course-1"), path.courses)
        assertEquals("FREE", path.requiredTier)
        assertEquals(ReviewStatus.DRAFT, path.reviewStatus)
    }

    // ── Parsing: Section types ──────────────────────────────────────────

    @Test
    fun `parseSection parses text section`() {
        val json = JSONObject("""
        {
            "type": "text",
            "id": "sec-1",
            "title": "Overview",
            "content": "Some markdown content"
        }
        """)
        val section = ContentParsing.parseSection(json)

        assertTrue(section is Section.Text)
        assertEquals("sec-1", section.id)
        assertEquals("Overview", section.title)
        assertEquals("Some markdown content", (section as Section.Text).content)
    }

    @Test
    fun `parseSection parses quiz section`() {
        val json = JSONObject("""
        {
            "type": "quiz",
            "id": "quiz-1",
            "title": "Check",
            "questions": [
                {
                    "id": "q-1",
                    "text": "What is CAD?",
                    "type": "MULTIPLE_CHOICE",
                    "options": [
                        {"id": "a", "text": "Computer-Aided Design"},
                        {"id": "b", "text": "Something else"}
                    ],
                    "correctAnswer": "a",
                    "explanation": "CAD stands for Computer-Aided Design.",
                    "points": 1
                }
            ]
        }
        """)
        val section = ContentParsing.parseSection(json)

        assertTrue(section is Section.Quiz)
        val quiz = section as Section.Quiz
        assertEquals(1, quiz.questions.size)
        assertEquals("q-1", quiz.questions[0].id)
        assertEquals(QuestionType.MULTIPLE_CHOICE, quiz.questions[0].type)
        assertEquals("a", quiz.questions[0].correctAnswer)
        assertEquals(2, quiz.questions[0].options!!.size)
    }

    @Test
    fun `parseSection parses demonstration section`() {
        val json = JSONObject("""
        {
            "type": "demonstration",
            "id": "demo-1",
            "title": "Extrude Demo",
            "description": "See extrusion in action",
            "operationName": "Extrude",
            "classification": "THREE_JS_GEOMETRY_PREVIEW"
        }
        """)
        val section = ContentParsing.parseSection(json)

        assertTrue(section is Section.Demonstration)
        val demo = section as Section.Demonstration
        assertEquals("Extrude", demo.operationName)
        assertEquals(ContentClassification.THREE_JS_GEOMETRY_PREVIEW, demo.classification)
    }

    // ── Parsing: Question types ─────────────────────────────────────────

    @Test
    fun `parseQuestion parses numeric question`() {
        val json = JSONObject("""
        {
            "id": "q-num",
            "text": "What is 2+2?",
            "type": "NUMERIC",
            "correctAnswer": "4",
            "tolerance": 0.1,
            "unit": "units",
            "explanation": "Basic arithmetic.",
            "points": 2
        }
        """)
        val question = ContentParsing.parseQuestion(json)

        assertEquals(QuestionType.NUMERIC, question.type)
        assertEquals("4", question.correctAnswer)
        assertEquals(0.1, question.tolerance!!, 0.001)
        assertEquals("units", question.unit)
        assertEquals(2, question.points)
    }

    @Test
    fun `parseQuestion parses true-false question`() {
        val json = JSONObject("""
        {
            "id": "q-tf",
            "text": "Is CAD useful?",
            "type": "TRUE_FALSE",
            "correctAnswer": "true",
            "explanation": "Yes, CAD is useful.",
            "points": 1
        }
        """)
        val question = ContentParsing.parseQuestion(json)

        assertEquals(QuestionType.TRUE_FALSE, question.type)
        assertEquals("true", question.correctAnswer)
        assertNull(question.options)
    }

    // ── Parsing: Unknown section type ───────────────────────────────────

    @Test(expected = IllegalArgumentException::class)
    fun `parseSection throws on unknown type`() {
        val json = JSONObject("""
        {
            "type": "unknown_type",
            "id": "sec-1",
            "title": "Bad"
        }
        """)
        ContentParsing.parseSection(json)
    }
}

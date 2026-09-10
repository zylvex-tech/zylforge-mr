import Foundation

// MARK: - Schema Metadata

/// Current schema version. Breaking changes increment this.
let contentSchemaVersion = 1

// MARK: - Enums

/// Classification of content fidelity.
enum ContentClassification: String, Codable, CaseIterable {
    /// Real Three.js geometry construction on mobile (NOT authoritative engineering geometry).
    case threeJSGeometryPreview = "THREE_JS_GEOMETRY_PREVIEW"
    /// Conceptual/simplified visual demonstration (not engineering geometry).
    case educationalVisualization = "EDUCATIONAL_VISUALIZATION"
    /// Reference data: lookup tables, material properties, standards.
    case referenceData = "REFERENCE_DATA"
    /// Theory, history, methodology — text and diagrams only.
    case conceptual = "CONCEPTUAL"
}

/// Review status for content quality control.
enum ReviewStatus: String, Codable, CaseIterable {
    case draft = "DRAFT"
    case inReview = "IN_REVIEW"
    case approved = "APPROVED"
    case published = "PUBLISHED"
}

/// Content level within the learning hierarchy.
enum ContentLevel: String, Codable, CaseIterable {
    case beginner = "BEGINNER"
    case intermediate = "INTERMEDIATE"
    case advanced = "ADVANCED"
    case expert = "EXPERT"
}

/// Type of quiz question.
enum QuestionType: String, Codable {
    case multipleChoice = "MULTIPLE_CHOICE"
    case numeric = "NUMERIC"
    case trueFalse = "TRUE_FALSE"
}

/// Type of assessment.
enum AssessmentType: String, Codable {
    case quiz = "QUIZ"
    case practical = "PRACTICAL"
    case portfolio = "PORTFOLIO"
}

/// Grading method for assessments.
enum GradingMethod: String, Codable {
    case automatic = "AUTOMATIC"
    case peer = "PEER"
    case instructor = "INSTRUCTOR"
}

/// Competency level.
enum CompetencyLevel: String, Codable, CaseIterable {
    case foundational = "FOUNDATIONAL"
    case applied = "APPLIED"
    case advanced = "ADVANCED"
    case expert = "EXPERT"
}

// MARK: - Content Entities

/// A learning path — the top-level organizational unit.
struct LearningPath: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let contentVersion: String
    let title: String
    let description: String
    let domain: String
    let level: ContentLevel
    let estimatedHours: Int
    let prerequisites: [String]
    let learningObjectives: [String]
    let courses: [String] // Ordered course IDs
    let requiredTier: String
    let classification: ContentClassification
    let reviewStatus: ReviewStatus
    let localizationKey: String?
    let author: String?
    let reviewer: String?

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        contentVersion: String,
        title: String,
        description: String,
        domain: String,
        level: ContentLevel,
        estimatedHours: Int,
        prerequisites: [String] = [],
        learningObjectives: [String],
        courses: [String],
        requiredTier: String = "FREE",
        classification: ContentClassification = .conceptual,
        reviewStatus: ReviewStatus = .draft,
        localizationKey: String? = nil,
        author: String? = nil,
        reviewer: String? = nil
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.contentVersion = contentVersion
        self.title = title
        self.description = description
        self.domain = domain
        self.level = level
        self.estimatedHours = estimatedHours
        self.prerequisites = prerequisites
        self.learningObjectives = learningObjectives
        self.courses = courses
        self.requiredTier = requiredTier
        self.classification = classification
        self.reviewStatus = reviewStatus
        self.localizationKey = localizationKey
        self.author = author
        self.reviewer = reviewer
    }
}

/// A course within a learning path.
struct Course: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let contentVersion: String
    let pathId: String
    let title: String
    let description: String
    let domain: String
    let level: ContentLevel
    let estimatedHours: Int
    let prerequisites: [String]
    let learningObjectives: [String]
    let modules: [String] // Ordered module IDs
    let requiredTier: String
    let classification: ContentClassification
    let reviewStatus: ReviewStatus
    let localizationKey: String?
    let author: String?
    let reviewer: String?

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        contentVersion: String,
        pathId: String,
        title: String,
        description: String,
        domain: String,
        level: ContentLevel,
        estimatedHours: Int,
        prerequisites: [String] = [],
        learningObjectives: [String],
        modules: [String],
        requiredTier: String = "FREE",
        classification: ContentClassification = .conceptual,
        reviewStatus: ReviewStatus = .draft,
        localizationKey: String? = nil,
        author: String? = nil,
        reviewer: String? = nil
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.contentVersion = contentVersion
        self.pathId = pathId
        self.title = title
        self.description = description
        self.domain = domain
        self.level = level
        self.estimatedHours = estimatedHours
        self.prerequisites = prerequisites
        self.learningObjectives = learningObjectives
        self.modules = modules
        self.requiredTier = requiredTier
        self.classification = classification
        self.reviewStatus = reviewStatus
        self.localizationKey = localizationKey
        self.author = author
        self.reviewer = reviewer
    }
}

/// A module within a course.
struct Module: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let contentVersion: String
    let courseId: String
    let title: String
    let description: String
    let domain: String
    let level: ContentLevel
    let estimatedMinutes: Int
    let prerequisites: [String]
    let learningObjectives: [String]
    let lessons: [String] // Ordered lesson IDs
    let skillFocus: [String]
    let requiredTier: String
    let classification: ContentClassification
    let reviewStatus: ReviewStatus
    let localizationKey: String?
    let author: String?
    let reviewer: String?

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        contentVersion: String,
        courseId: String,
        title: String,
        description: String,
        domain: String,
        level: ContentLevel,
        estimatedMinutes: Int,
        prerequisites: [String] = [],
        learningObjectives: [String],
        lessons: [String],
        skillFocus: [String] = [],
        requiredTier: String = "FREE",
        classification: ContentClassification = .conceptual,
        reviewStatus: ReviewStatus = .draft,
        localizationKey: String? = nil,
        author: String? = nil,
        reviewer: String? = nil
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.contentVersion = contentVersion
        self.courseId = courseId
        self.title = title
        self.description = description
        self.domain = domain
        self.level = level
        self.estimatedMinutes = estimatedMinutes
        self.prerequisites = prerequisites
        self.learningObjectives = learningObjectives
        self.lessons = lessons
        self.skillFocus = skillFocus
        self.requiredTier = requiredTier
        self.classification = classification
        self.reviewStatus = reviewStatus
        self.localizationKey = localizationKey
        self.author = author
        self.reviewer = reviewer
    }
}

/// A lesson within a module.
struct Lesson: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let contentVersion: String
    let moduleId: String
    let title: String
    let description: String
    let domain: String
    let level: ContentLevel
    let estimatedMinutes: Int
    let prerequisites: [String]
    let learningObjectives: [String]
    let sections: [Section]
    let classification: ContentClassification
    let requiredCapabilities: [String]
    let reviewStatus: ReviewStatus
    let localizationKey: String?
    let author: String?
    let reviewer: String?

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        contentVersion: String,
        moduleId: String,
        title: String,
        description: String,
        domain: String,
        level: ContentLevel,
        estimatedMinutes: Int,
        prerequisites: [String] = [],
        learningObjectives: [String],
        sections: [Section],
        classification: ContentClassification = .conceptual,
        requiredCapabilities: [String] = [],
        reviewStatus: ReviewStatus = .draft,
        localizationKey: String? = nil,
        author: String? = nil,
        reviewer: String? = nil
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.contentVersion = contentVersion
        self.moduleId = moduleId
        self.title = title
        self.description = description
        self.domain = domain
        self.level = level
        self.estimatedMinutes = estimatedMinutes
        self.prerequisites = prerequisites
        self.learningObjectives = learningObjectives
        self.sections = sections
        self.classification = classification
        self.requiredCapabilities = requiredCapabilities
        self.reviewStatus = reviewStatus
        self.localizationKey = localizationKey
        self.author = author
        self.reviewer = reviewer
    }
}

// MARK: - Section

/// A section within a lesson. Discriminated by `type` field.
enum Section: Codable, Identifiable {
    case text(TextSection)
    case reference(ReferenceSection)
    case demonstration(DemonstrationSection)
    case exercise(ExerciseSection)
    case quiz(QuizSection)

    var id: String {
        switch self {
        case .text(let s): return s.id
        case .reference(let s): return s.id
        case .demonstration(let s): return s.id
        case .exercise(let s): return s.id
        case .quiz(let s): return s.id
        }
    }

    var title: String {
        switch self {
        case .text(let s): return s.title
        case .reference(let s): return s.title
        case .demonstration(let s): return s.title
        case .exercise(let s): return s.title
        case .quiz(let s): return s.title
        }
    }

    // MARK: Codable

    private enum CodingKeys: String, CodingKey {
        case type
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let type = try container.decode(String.self, forKey: .type)

        switch type {
        case "text":
            self = try .text(TextSection(from: decoder))
        case "reference":
            self = try .reference(ReferenceSection(from: decoder))
        case "demonstration":
            self = try .demonstration(DemonstrationSection(from: decoder))
        case "exercise":
            self = try .exercise(ExerciseSection(from: decoder))
        case "quiz":
            self = try .quiz(QuizSection(from: decoder))
        default:
            throw DecodingError.dataCorruptedError(
                forKey: .type,
                in: container,
                debugDescription: "Unknown section type: \(type)"
            )
        }
    }

    func encode(to encoder: Encoder) throws {
        switch self {
        case .text(let s): try s.encode(to: encoder)
        case .reference(let s): try s.encode(to: encoder)
        case .demonstration(let s): try s.encode(to: encoder)
        case .exercise(let s): try s.encode(to: encoder)
        case .quiz(let s): try s.encode(to: encoder)
        }
    }
}

/// Narrative instructional content.
struct TextSection: Codable, Identifiable {
    let type: String
    let id: String
    let title: String
    let content: String // Markdown
}

/// Engineering reference block.
struct ReferenceSection: Codable, Identifiable {
    let type: String
    let id: String
    let title: String
    let content: String // Markdown with tables
    let referenceSource: String?
}

/// Interactive3D demonstration.
struct DemonstrationSection: Codable, Identifiable {
    let type: String
    let id: String
    let title: String
    let description: String
    let operationName: String
    let classification: ContentClassification
    let parameters: [String: AnyCodable]?

    private enum CodingKeys: String, CodingKey {
        case type, id, title, description, operationName, classification, parameters
    }
}

/// Guided exercise.
struct ExerciseSection: Codable, Identifiable {
    let type: String
    let id: String
    let title: String
    let description: String
    let instructions: [String]
    let operationName: String?
    let classification: ContentClassification?
    let validationCriteria: [String]
}

/// Knowledge check quiz.
struct QuizSection: Codable, Identifiable {
    let type: String
    let id: String
    let title: String
    let questions: [Question]
}

// MARK: - Question

/// A quiz question.
struct Question: Codable, Identifiable {
    let id: String
    let text: String
    let type: QuestionType
    let options: [QuestionOption]?
    let correctAnswer: String
    let tolerance: Double?
    let unit: String?
    let explanation: String
    let points: Int

    init(
        id: String,
        text: String,
        type: QuestionType,
        options: [QuestionOption]? = nil,
        correctAnswer: String,
        tolerance: Double? = nil,
        unit: String? = nil,
        explanation: String,
        points: Int = 1
    ) {
        self.id = id
        self.text = text
        self.type = type
        self.options = options
        self.correctAnswer = correctAnswer
        self.tolerance = tolerance
        self.unit = unit
        self.explanation = explanation
        self.points = points
    }
}

/// An option for a multiple-choice question.
struct QuestionOption: Codable, Identifiable {
    let id: String
    let text: String
}

// MARK: - Assessment

/// An assessment within a course.
struct Assessment: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let contentVersion: String
    let courseId: String
    let title: String
    let description: String
    let type: AssessmentType
    let passThreshold: Int
    let questions: [Question]?
    let practicalBrief: String?
    let gradingMethod: GradingMethod
    let reviewStatus: ReviewStatus

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        contentVersion: String,
        courseId: String,
        title: String,
        description: String,
        type: AssessmentType,
        passThreshold: Int,
        questions: [Question]? = nil,
        practicalBrief: String? = nil,
        gradingMethod: GradingMethod = .automatic,
        reviewStatus: ReviewStatus = .draft
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.contentVersion = contentVersion
        self.courseId = courseId
        self.title = title
        self.description = description
        self.type = type
        self.passThreshold = passThreshold
        self.questions = questions
        self.practicalBrief = practicalBrief
        self.gradingMethod = gradingMethod
        self.reviewStatus = reviewStatus
    }
}

// MARK: - Competency

/// A competency that can be evidenced.
struct Competency: Codable, Identifiable {
    let id: String
    let schemaVersion: Int
    let title: String
    let description: String
    let domain: String
    let level: CompetencyLevel
    let evidenceRequired: Int

    init(
        id: String,
        schemaVersion: Int = contentSchemaVersion,
        title: String,
        description: String,
        domain: String,
        level: CompetencyLevel,
        evidenceRequired: Int = 1
    ) {
        self.id = id
        self.schemaVersion = schemaVersion
        self.title = title
        self.description = description
        self.domain = domain
        self.level = level
        self.evidenceRequired = evidenceRequired
    }
}

// MARK: - Content Package

/// A complete content package for offline bundling.
struct ContentPackage: Codable {
    let schemaVersion: Int
    let packageVersion: String
    let path: LearningPath
    let courses: [Course]
    let modules: [Module]
    let lessons: [Lesson]
    let assessments: [Assessment]
    let competencies: [Competency]
}

// MARK: - AnyCodable Helper

/// A type-erasing wrapper for Codable conformance of heterogeneous dictionaries.
struct AnyCodable: Codable {
    let value: Any

    init(_ value: Any) {
        self.value = value
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let intValue = try? container.decode(Int.self) {
            value = intValue
        } else if let doubleValue = try? container.decode(Double.self) {
            value = doubleValue
        } else if let stringValue = try? container.decode(String.self) {
            value = stringValue
        } else if let boolValue = try? container.decode(Bool.self) {
            value = boolValue
        } else {
            throw DecodingError.dataCorruptedError(
                in: container,
                debugDescription: "Unsupported type"
            )
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        if let intValue = value as? Int {
            try container.encode(intValue)
        } else if let doubleValue = value as? Double {
            try container.encode(doubleValue)
        } else if let stringValue = value as? String {
            try container.encode(stringValue)
        } else if let boolValue = value as? Bool {
            try container.encode(boolValue)
        } else {
            throw EncodingError.invalidValue(
                value,
                EncodingError.Context(
                    codingPath: container.codingPath,
                    debugDescription: "Unsupported type"
                )
            )
        }
    }
}

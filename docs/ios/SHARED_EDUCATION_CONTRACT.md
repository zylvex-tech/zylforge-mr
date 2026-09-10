# ZylForge Education — Shared Content Contract

**Version:** 1.0 (2026-09-10)
**Status:** Specification — enforced by JSON Schema

---

## 1. Purpose

This document defines the cross-platform content contract for ZylForge Education. Both Android and iOS consume the same content format. The JSON Schema at `ios/SharedContentSchema.json` is the single source of truth.

**Rule:** Content meaning must remain identical across platforms. Platform rendering may differ. Business meaning must not.

---

## 2. Content Hierarchy

```
ContentPackage
└── LearningPath (domain-scoped)
    └── Course (topic area)
        └── Module (skill cluster)
            └── Lesson (single concept)
                ├── Section.Text (narrative content)
                ├── Section.Reference (data table, formula)
                ├── Section.Demonstration (3D viewport)
                ├── Section.Exercise (guided practice)
                └── Section.Quiz (knowledge check)
                    └── Question
        └── Assessment
            └── Question
    └── Competency
```

---

## 3. Entity Definitions

### 3.1 ContentPackage

The top-level container. A complete content package for offline bundling.

| Field | Type | Required | Description |
|---|---|---|---|
| schemaVersion | Int | Yes | Schema version (currently1) |
| packageVersion | String | Yes | Content version (e.g., "1.0.0") |
| path | LearningPath | Yes | The learning path |
| courses | [Course] | Yes | All courses in the package |
| modules | [Module] | Yes | All modules in the package |
| lessons | [Lesson] | Yes | All lessons in the package |
| assessments | [Assessment] | Yes | All assessments |
| competencies | [Competency] | Yes | All competencies |

### 3.2 LearningPath

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Unique path identifier |
| schemaVersion | Int | No | 1 | Schema version |
| contentVersion | String | Yes | — | Content version |
| title | String | Yes | — | Display title |
| description | String | Yes | — | One-paragraph summary |
| domain | String | Yes | — | Domain ID (e.g., "mechanical") |
| level | ContentLevel | Yes | — | Difficulty level |
| estimatedHours | Int | Yes | — | Total effort estimate |
| prerequisites | [String] | No | [] | Required path IDs |
| learningObjectives | [String] | Yes | — | What the learner will achieve |
| courses | [String] | Yes | — | Ordered course IDs |
| requiredTier | String | No | "FREE" | Minimum entitlement tier |
| classification | ContentClassification | No | CONCEPTUAL | Content fidelity classification |
| reviewStatus | ReviewStatus | No | DRAFT | Review status |
| localizationKey | String? | No | nil | Future localization key |
| author | String? | No | nil | Content author |
| reviewer | String? | No | nil | Content reviewer |

### 3.3 Course

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Unique course identifier |
| schemaVersion | Int | No | 1 | Schema version |
| contentVersion | String | Yes | — | Content version |
| pathId | String | Yes | — | Parent path ID |
| title | String | Yes | — | Display title |
| description | String | Yes | — | Course description |
| domain | String | Yes | — | Domain ID |
| level | ContentLevel | Yes | — | Difficulty level |
| estimatedHours | Int | Yes | — | Effort estimate |
| prerequisites | [String] | No | [] | Required course IDs |
| learningObjectives | [String] | Yes | — | Learning objectives |
| modules | [String] | Yes | — | Ordered module IDs |
| requiredTier | String | No | "FREE" | Minimum tier |
| classification | ContentClassification | No | CONCEPTUAL | Classification |
| reviewStatus | ReviewStatus | No | DRAFT | Review status |
| localizationKey | String? | No | nil | Localization key |
| author | String? | No | nil | Author |
| reviewer | String? | No | nil | Reviewer |

### 3.4 Module

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Unique module identifier |
| schemaVersion | Int | No | 1 | Schema version |
| contentVersion | String | Yes | — | Content version |
| courseId | String | Yes | — | Parent course ID |
| title | String | Yes | — | Display title |
| description | String | Yes | — | Module description |
| domain | String | Yes | — | Domain ID |
| level | ContentLevel | Yes | — | Difficulty level |
| estimatedMinutes | Int | Yes | — | Effort estimate in minutes |
| prerequisites | [String] | No | [] | Required module IDs |
| learningObjectives | [String] | Yes | — | Learning objectives |
| lessons | [String] | Yes | — | Ordered lesson IDs |
| skillFocus | [String] | No | [] | Skills developed |
| requiredTier | String | No | "FREE" | Minimum tier |
| classification | ContentClassification | No | CONCEPTUAL | Classification |
| reviewStatus | ReviewStatus | No | DRAFT | Review status |
| localizationKey | String? | No | nil | Localization key |
| author | String? | No | nil | Author |
| reviewer | String? | No | nil | Reviewer |

### 3.5 Lesson

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Unique lesson identifier |
| schemaVersion | Int | No | 1 | Schema version |
| contentVersion | String | Yes | — | Content version |
| moduleId | String | Yes | — | Parent module ID |
| title | String | Yes | — | Display title |
| description | String | Yes | — | Lesson description |
| domain | String | Yes | — | Domain ID |
| level | ContentLevel | Yes | — | Difficulty level |
| estimatedMinutes | Int | Yes | — | Effort estimate |
| prerequisites | [String] | No | [] | Required lesson IDs |
| learningObjectives | [String] | Yes | — | Learning objectives |
| sections | [Section] | Yes | — | Ordered content sections |
| classification | ContentClassification | No | CONCEPTUAL | Classification |
| requiredCapabilities | [String] | No | [] | Required capabilities |
| reviewStatus | ReviewStatus | No | DRAFT | Review status |
| localizationKey | String? | No | nil | Localization key |
| author | String? | No | nil | Author |
| reviewer | String? | No | nil | Reviewer |

### 3.6 Section

A section within a lessons. Discriminated by `type` field.

**JSON format:**
```json
{
  "type": "text" | "reference" | "demonstration" | "exercise" | "quiz",
  "id": "string",
  "title": "string",
  ... type-specific fields
}
```

#### Text Section
| Field | Type | Required | Description |
|---|---|---|---|
| type | "text" | Yes | Discriminator |
| id | String | Yes | Section ID |
| title | String | Yes | Section title |
| content | String | Yes | Markdown content |

#### Reference Section
| Field | Type | Required | Description |
|---|---|---|---|
| type | "reference" | Yes | Discriminator |
| id | String | Yes | Section ID |
| title | String | Yes | Section title |
| content | String | Yes | Markdown with tables |
| referenceSource | String? | No | Source citation (e.g., "ISO 10303") |

#### Demonstration Section
| Field | Type | Required | Description |
|---|---|---|---|
| type | "demonstration" | Yes | Discriminator |
| id | String | Yes | Section ID |
| title | String | Yes | Section title |
| description | String | Yes | What the demonstration shows |
| operationName | String | Yes | Operation name (e.g., "Extrude", "Box") |
| classification | ContentClassification | Yes | Content fidelity classification |
| parameters | [String: Any] | No | Operation parameters |

#### Exercise Section
| Field | Type | Required | Description |
|---|---|---|---|
| type | "exercise" | Yes | Discriminator |
| id | String | Yes | Section ID |
| title | String | Yes | Section title |
| description | String | Yes | Exercise description |
| instructions | [String] | Yes | Step-by-step instructions |
| operationName | String? | No | Associated operation |
| classification | ContentClassification? | No | Classification |
| validationCriteria | [String] | No | Success criteria |

#### Quiz Section
| Field | Type | Required | Description |
|---|---|---|---|
| type | "quiz" | Yes | Discriminator |
| id | String | Yes | Section ID |
| title | String | Yes | Section title |
| questions | [Question] | Yes | Quiz questions |

### 3.7 Question

| Field | Type | Required | Description |
|---|---|---|---|
| id | String | Yes | Question ID |
| text | String | Yes | Question text |
| type | QuestionType | Yes | Question type |
| options | [QuestionOption]? | No | Options (MULTIPLE_CHOICE only) |
| correctAnswer | String | Yes | Correct answer (option ID, value, or text) |
| tolerance | Double? | No | Acceptable range (NUMERIC only) |
| unit | String? | No | Expected unit (NUMERIC only) |
| explanation | String | Yes | Explanation shown after answering |
| points | Int | No | Points (default:1) |

### 3.8 Assessment

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Assessment ID |
| schemaVersion | Int | No | 1 | Schema version |
| contentVersion | String | Yes | — | Content version |
| courseId | String | Yes | — | Parent course ID |
| title | String | Yes | — | Display title |
| description | String | Yes | — | Description |
| type | AssessmentType | Yes | — | Assessment type |
| passThreshold | Int | Yes | — | Minimum score (0-100) |
| questions | [Question]? | No | nil | Questions (QUIZ type) |
| practicalBrief | String? | No | nil | Task brief (PRACTICAL type) |
| gradingMethod | GradingMethod | No | AUTOMATIC | Grading method |
| reviewStatus | ReviewStatus | No | DRAFT | Review status |

### 3.9 Competency

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| id | String | Yes | — | Competency ID |
| schemaVersion | Int | No | 1 | Schema version |
| title | String | Yes | — | Display title |
| description | String | Yes | — | What this proves |
| domain | String | Yes | — | Domain ID |
| level | CompetencyLevel | Yes | — | Competency level |
| evidenceRequired | Int | No | 1 | Minimum evidence items |

---

## 4. Enumerations

### ContentLevel
`BEGINNER` | `INTERMEDIATE` | `ADVANCED` | `EXPERT`

### ContentClassification
`THREE_JS_GEOMETRY_PREVIEW` | `EDUCATIONAL_VISUALIZATION` | `REFERENCE_DATA` | `CONCEPTUAL`

### ReviewStatus
`DRAFT` | `IN_REVIEW` | `APPROVED` | `PUBLISHED`

### QuestionType
`MULTIPLE_CHOICE` | `NUMERIC` | `TRUE_FALSE`

### AssessmentType
`QUIZ` | `PRACTICAL` | `PORTFOLIO`

### GradingMethod
`AUTOMATIC` | `PEER` | `INSTRUCTOR`

### CompetencyLevel
`FOUNDATIONAL` | `APPLIED` | `ADVANCED` | `EXPERT`

---

## 5. Versioning

### schemaVersion (Int)

The schema version. Breaking changes to the content format increment this number. Current version: 1.

Consumers must reject content with a higher schema version than they support.

### contentVersion (String)

Semantic version of the content itself (e.g., "1.0.0", "1.1.0"). Non-breaking content updates (typo fixes, new lessons) increment the minor or patch version.

---

## 6. Cross-Platform Consumption

Both Android and iOS consume the same JSON files:

```
content/
├── path.json              → LearningPath
├── courses.json           → [Course]
├── modules.json           → [Module]
├── lessons/
│   ├── lesson-*.json      → Lesson
├── assessments.json       → [Assessment]
└── competencies.json      → [Competency]
```

### Android
`ContentLoader.kt` uses `org.json.JSONObject`/`JSONArray` to parse the JSON files from `assets/education/`.

### iOS
`ContentLoader.swift` uses `JSONDecoder` with `CodingKeys` to parse the same JSON files from the app bundle.

### JSON Schema
`SharedContentSchema.json` defines the contract formally. It can be used for:
- Validating content files before publishing
- Generating model code (future)
- Documentation

---

## 7. Content Classification Rules

Every interactive activity must display its classification. Never present educational visualizations as authoritative engineering geometry.

| Classification | Visual Treatment | Disclosure |
|---|---|---|
| THREE_JS_GEOMETRY_PREVIEW | Full visual fidelity, ZfTeal accents | Label: "Geometry Preview" |
| EDUCATIONAL_VISUALIZATION | Dimmed visuals, asterisk marker | Disclosure card: "Educational visualization — not engineering geometry" |
| REFERENCE_DATA | Data tables, no 3D viewport | Source citation |
| CONCEPTUAL | Text and diagrams | No special treatment |

---

## 8. Adding New Content

1. Author content following this contract
2. Validate against `SharedContentSchema.json`
3. Run `ContentValidator` on the content package
4. Add JSON files to the content directory
5. Test on both platforms
6. Increment `contentVersion`

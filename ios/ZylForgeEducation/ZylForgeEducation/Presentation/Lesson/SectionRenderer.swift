import SwiftUI

/// Renders a lesson section based on its type.
struct SectionRenderer: View {
    let section: Section
    let lessonId: String

    var body: some View {
        switch section {
        case .text(let text):
            TextSectionView(text: text)
        case .reference(let reference):
            ReferenceSectionView(reference: reference)
        case .demonstration(let demo):
            DemonstrationSectionView(demo: demo)
        case .exercise(let exercise):
            ExerciseSectionView(exercise: exercise)
        case .quiz(let quiz):
            QuizSectionView(quiz: quiz, lessonId: lessonId)
        }
    }
}

// MARK: - Text Section

private struct TextSectionView: View {
    let text: Section.Text

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            Text(text.title)
                .zfTitle()

            MarkdownView(markdown: text.content)
        }
    }
}

// MARK: - Reference Section

private struct ReferenceSectionView: View {
    let reference: Section.Reference

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            HStack {
                Image(systemName: "book.fill")
                    .foregroundStyle(.zfTeal)
                Text(reference.title)
                    .zfTitle()
            }

            MarkdownView(markdown: reference.content)

            if let source = reference.referenceSource {
                HStack(spacing: 4) {
                    Image(systemName: "info.circle")
                        .font(.caption)
                    Text("Source: \(source)")
                        .zfCaption2()
                }
                .foregroundStyle(.zfSecondaryLabel)
                .padding(.top, ZfSpacing.xs)
            }
        }
    }
}

// MARK: - Demonstration Section

private struct DemonstrationSectionView: View {
    let demo: Section.Demonstration

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            HStack {
                Image(systemName: "eye.fill")
                    .foregroundStyle(.zfTeal)
                Text(demo.title)
                    .zfTitle()
            }

            Text(demo.description)
                .zfBody()

            // Classification badge
            ClassificationBadge(classification: demo.classification)

            // 3D viewport placeholder
            ThreeViewport(operationName: demo.operationName, parameters: demo.parameters)
                .frame(height: 300)
                .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
        }
    }
}

// MARK: - Exercise Section

private struct ExerciseSectionView: View {
    let exercise: Section.Exercise

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            HStack {
                Image(systemName: "pencil.and.ruler.fill")
                    .foregroundStyle(.zfTeal)
                Text(exercise.title)
                    .zfTitle()
            }

            Text(exercise.description)
                .zfBody()

            if let classification = exercise.classification {
                ClassificationBadge(classification: classification)
            }

            // Instructions
            VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                Text("Instructions")
                    .zfHeadline()

                ForEach(Array(exercise.instructions.enumerated()), id: \.offset) { index, instruction in
                    HStack(alignment: .top, spacing: ZfSpacing.sm) {
                        Text("\(index + 1).")
                            .zfCallout()
                            .foregroundStyle(.zfTeal)
                            .frame(width: 24, alignment: .trailing)

                        Text(instruction)
                            .zfCallout()
                    }
                }
            }
            .padding(ZfSpacing.md)
            .background(.zfSurface)
            .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))

            // Validation criteria
            if !exercise.validationCriteria.isEmpty {
                VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                    Text("Success Criteria")
                        .zfHeadline()

                    ForEach(exercise.validationCriteria, id: \.self) { criterion in
                        HStack(alignment: .top, spacing: ZfSpacing.sm) {
                            Image(systemName: "checkmark.circle")
                                .foregroundStyle(.zfTeal)
                            Text(criterion)
                                .zfCallout()
                        }
                    }
                }
                .padding(ZfSpacing.md)
                .background(.zfSurface)
                .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
            }

            // Viewport if applicable
            if let operationName = exercise.operationName {
                ThreeViewport(operationName: operationName, parameters: [:])
                    .frame(height: 250)
                    .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
            }
        }
    }
}

// MARK: - Classification Badge

struct ClassificationBadge: View {
    let classification: ContentClassification

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: iconName)
                .font(.caption)
            Text(classification.displayName)
                .zfCaption2()
        }
        .padding(.horizontal, ZfSpacing.sm)
        .padding(.vertical, 4)
        .background(badgeColor.opacity(0.15))
        .foregroundStyle(badgeColor)
        .clipShape(Capsule())
    }

    private var iconName: String {
        switch classification {
        case .threeJsGeometryPreview: return "cube"
        case .educationalVisualization: return "eye"
        case .referenceData: return "book"
        case .conceptual: return "lightbulb"
        }
    }

    private var badgeColor: Color {
        switch classification {
        case .threeJsGeometryPreview: return .zfTeal
        case .educationalVisualization: return .orange
        case .referenceData: return .blue
        case .conceptual: return .purple
        }
    }
}

// MARK: - ContentClassification Display Name

extension ContentClassification {
    var displayName: String {
        switch self {
        case .threeJsGeometryPreview: return "Geometry Preview"
        case .educationalVisualization: return "Educational Visualization"
        case .referenceData: return "Reference Data"
        case .conceptual: return "Conceptual"
        }
    }
}

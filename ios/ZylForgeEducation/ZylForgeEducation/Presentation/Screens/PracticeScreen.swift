import SwiftUI

struct PracticeScreen: View {
    @EnvironmentObject private var contentRepo: ContentRepository
    @EnvironmentObject private var progressStore: LocalProgressStore

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: ZfSpacing.lg) {
                    // Header
                    VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                        Text("Practice")
                            .zfLargeTitle()
                        Text("Reinforce your skills with guided exercises")
                            .zfBody()
                            .foregroundStyle(.zfSecondaryLabel)
                    }
                    .padding(.horizontal, ZfSpacing.md)

                    // Exercise list from all lessons
                    let exercises = allExercises()
                    if exercises.isEmpty {
                        emptyState
                    } else {
                        ForEach(Array(exercises.enumerated()), id: \.offset) { _, item in
                            NavigationLink(destination: LessonDetailScreen(lesson: item.lesson)) {
                                exerciseCard(exercise: item.exercise, lessonTitle: item.lesson.title, lessonId: item.lesson.id)
                            }
                            .buttonStyle(.plain)
                        }
                        .padding(.horizontal, ZfSpacing.md)
                    }
                }
                .padding(.vertical, ZfSpacing.lg)
            }
            .background(.zfBackground)
        }
    }

    private var emptyState: some View {
        VStack(spacing: ZfSpacing.md) {
            Image(systemName: "pencil.and.ruler.fill")
                .font(.system(size: 48))
                .foregroundStyle(.zfZinc500)
            Text("No exercises available yet")
                .zfHeadline()
                .foregroundStyle(.zfSecondaryLabel)
            Text("Complete lessons to unlock practice exercises")
                .zfCallout()
                .foregroundStyle(.zfZinc500)
        }
        .frame(maxWidth: .infinity)
        .padding(.top, ZfSpacing.xl * 2)
    }

    private func exerciseCard(exercise: Section.Exercise, lessonTitle: String, lessonId: String) -> some View {
        let isComplete = progressStore.isSectionComplete(lessonId: lessonId, sectionId: exercise.id)

        return VStack(alignment: .leading, spacing: ZfSpacing.sm) {
            HStack {
                Image(systemName: isComplete ? "checkmark.circle.fill" : "pencil.and.ruler.fill")
                    .foregroundStyle(isComplete ? .green : .zfTeal)

                Text(exercise.title)
                    .zfHeadline()

                Spacer()

                if isComplete {
                    Text("Done")
                        .zfCaption2()
                        .foregroundStyle(.green)
                }
            }

            Text(exercise.description)
                .zfCallout()
                .foregroundStyle(.zfSecondaryLabel)
                .lineLimit(2)

            Text("From: \(lessonTitle)")
                .zfCaption2()
                .foregroundStyle(.zfZinc500)
        }
        .padding(ZfSpacing.md)
        .background(.zfSurface)
        .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
    }

    private func allExercises() -> [(exercise: Section.Exercise, lesson: Lesson)] {
        var results: [(Section.Exercise, Lesson)] = []
        for path in contentRepo.allPaths() {
            for courseId in path.courses {
                guard let course = contentRepo.course(byId: courseId) else { continue }
                for moduleId in course.modules {
                    guard let module = contentRepo.module(byId: moduleId) else { continue }
                    for lessonId in module.lessons {
                        guard let lesson = contentRepo.lesson(byId: lessonId) else { continue }
                        for section in lesson.sections {
                            if case .exercise(let exercise) = section {
                                results.append((exercise, lesson))
                            }
                        }
                    }
                }
            }
        }
        return results
    }
}

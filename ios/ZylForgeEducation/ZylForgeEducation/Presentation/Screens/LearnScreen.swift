import SwiftUI

// MARK: - Learn Screen

struct LearnScreen: View {
    @EnvironmentObject var contentRepository: ContentRepository
    @EnvironmentObject var progressStore: LocalProgressStore

    var body: some View {
        NavigationStack {
            List {
                ForEach(contentRepository.allPaths()) { path in
                    Section {
                        ForEach(contentRepository.courses(forPath: path.id)) { course in
                            NavigationLink(destination: CourseDetailScreen(course: course)) {
                                CourseRow(course: course)
                            }
                        }
                    } header: {
                        Text(path.title)
                            .font(.system(.title3, design: .rounded, weight: .semibold))
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Learn")
        }
    }
}

// MARK: - Course Row

struct CourseRow: View {
    let course: Course

    var body: some View {
        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingXs) {
            Text(course.title)
                .zfBody()

            Text(course.description)
                .zfCaption()
                .lineLimit(2)

            HStack(spacing: ZylForgeTheme.spacingSm) {
                Label(course.level.rawValue.capitalized, systemImage: "chart.bar.fill")
                    .zfCaption2()

                Spacer()

                Label("\(course.estimatedHours)h", systemImage: "clock")
                    .zfCaption2()
            }
        }
        .padding(.vertical, ZylForgeTheme.spacingXs)
    }
}

// MARK: - Course Detail Screen

struct CourseDetailScreen: View {
    let course: Course
    @EnvironmentObject var contentRepository: ContentRepository

    var body: some View {
        List {
            // Course info
            Section {
                VStack(alignment: .leading, spacing: ZylForgeTheme.spacingSm) {
                    Text(course.description)
                        .zfBody()

                    if !course.learningObjectives.isEmpty {
                        Text("Learning Objectives")
                            .zfHeadline()

                        ForEach(course.learningObjectives, id: \.self) { objective in
                            HStack(alignment: .top, spacing: ZylForgeTheme.spacingSm) {
                                Image(systemName: "checkmark.circle.fill")
                                    .foregroundColor(.zfTeal)
                                    .font(.caption)
                                Text(objective)
                                    .zfCallout()
                            }
                        }
                    }
                }
            }

            // Modules
            Section("Modules") {
                ForEach(contentRepository.modules(forCourse: course.id)) { module in
                    NavigationLink(destination: ModuleDetailScreen(module: module)) {
                        ModuleRow(module: module)
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(course.title)
    }
}

// MARK: - Module Row

struct ModuleRow: View {
    let module: Module

    var body: some View {
        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingXs) {
            Text(module.title)
                .zfBody()

            Text("\(module.lessons.count) lessons · \(module.estimatedMinutes) min")
                .zfCaption()
        }
        .padding(.vertical, ZylForgeTheme.spacingXs)
    }
}

// MARK: - Module Detail Screen

struct ModuleDetailScreen: View {
    let module: Module
    @EnvironmentObject var contentRepository: ContentRepository
    @EnvironmentObject var progressStore: LocalProgressStore

    var body: some View {
        List {
            // Module info
            Section {
                VStack(alignment: .leading, spacing: ZylForgeTheme.spacingSm) {
                    Text(module.description)
                        .zfBody()

                    if !module.skillFocus.isEmpty {
                        Text("Skills")
                            .zfHeadline()

                        FlowLayout(spacing: ZylForgeTheme.spacingSm) {
                            ForEach(module.skillFocus, id: \.self) { skill in
                                Text(skill)
                                    .zfCaption()
                                    .padding(.horizontal, ZylForgeTheme.spacingSm)
                                    .padding(.vertical, ZylForgeTheme.spacingXs)
                                    .background(Color.zfTeal.opacity(0.1))
                                    .cornerRadius(ZylForgeTheme.cornerRadiusSmall)
                            }
                        }
                    }
                }
            }

            // Lessons
            Section("Lessons") {
                ForEach(module.lessons, id: \.self) { lessonId in
                    if let lesson = contentRepository.lesson(byId: lessonId) {
                        NavigationLink(destination: LessonDetailScreen(lesson: lesson)) {
                            LessonRow(lesson: lesson, isComplete: progressStore.isLessonComplete(lesson.id))
                        }
                    }
                }
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(module.title)
    }
}

// MARK: - Lesson Row

struct LessonRow: View {
    let lesson: Lesson
    let isComplete: Bool

    var body: some View {
        HStack(spacing: ZylForgeTheme.spacingMd) {
            Image(systemName: isComplete ? "checkmark.circle.fill" : "circle")
                .foregroundColor(isComplete ? .zfTeal : .zfZinc400)

            VStack(alignment: .leading, spacing: ZylForgeTheme.spacingXs) {
                Text(lesson.title)
                    .zfBody()

                Text("\(lesson.estimatedMinutes) min")
                    .zfCaption()
            }
        }
        .padding(.vertical, ZylForgeTheme.spacingXs)
    }
}

// MARK: - Flow Layout

/// A simple flow layout for tags/chips.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let result = layout(proposal: proposal, subviews: subviews)
        return result.size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let result = layout(proposal: proposal, subviews: subviews)
        for (index, frame) in result.frames.enumerated() {
            subviews[index].place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY), proposal: .init(frame.size))
        }
    }

    private func layout(proposal: ProposedViewSize, subviews: Subviews) -> (size: CGSize, frames: [CGRect]) {
        let maxWidth = proposal.width ?? .infinity
        var frames: [CGRect] = []
        var x: CGFloat = 0
        var y: CGFloat = 0
        var rowHeight: CGFloat = 0
        var maxX: CGFloat = 0

        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x + size.width > maxWidth && x > 0 {
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            frames.append(CGRect(origin: CGPoint(x: x, y: y), size: size))
            rowHeight = max(rowHeight, size.height)
            x += size.width + spacing
            maxX = max(maxX, x)
        }

        return (CGSize(width: maxX, height: y + rowHeight), frames)
    }
}

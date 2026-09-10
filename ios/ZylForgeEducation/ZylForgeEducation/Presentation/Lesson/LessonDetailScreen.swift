import SwiftUI

struct LessonDetailScreen: View {
    let lesson: Lesson
    @EnvironmentObject private var progressStore: LocalProgressStore
    @State private var currentSectionIndex = 0

    private var sections: [Section] { lesson.sections }

    var body: some View {
        VStack(spacing: 0) {
            // Progress bar
            ProgressView(value: sectionProgress)
                .tint(.zfTeal)
                .padding(.horizontal, ZfSpacing.md)

            // Section content
            TabView(selection: $currentSectionIndex) {
                ForEach(Array(sections.enumerated()), id: \.offset) { index, section in
                    ScrollView {
                        SectionRenderer(section: section, lessonId: lesson.id)
                            .padding(.horizontal, ZfSpacing.md)
                            .padding(.vertical, ZfSpacing.lg)
                    }
                    .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))

            // Navigation controls
            sectionNavigationBar
        }
        .navigationTitle(lesson.title)
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { recordLastAccessed() }
    }

    private var sectionProgress: Double {
        guard !sections.isEmpty else { return 0 }
        let completedCount = sections.filter { progressStore.isSectionComplete(lessonId: lesson.id, sectionId: $0.id) }.count
        return Double(completedCount) / Double(sections.count)
    }

    private var sectionNavigationBar: some View {
        HStack {
            Button {
                withAnimation { currentSectionIndex = max(0, currentSectionIndex - 1) }
            } label: {
                Image(systemName: "chevron.left")
                    .font(.body.weight(.semibold))
            }
            .disabled(currentSectionIndex == 0)
            .accessibilityLabel("Previous section")

            Spacer()

            Text("\(currentSectionIndex + 1) of \(sections.count)")
                .zfCaption()
                .foregroundStyle(.zfSecondaryLabel)

            Spacer()

            if currentSectionIndex < sections.count - 1 {
                Button {
                    markCurrentComplete()
                    withAnimation { currentSectionIndex += 1 }
                } label: {
                    HStack(spacing: 4) {
                        Text("Next")
                        Image(systemName: "chevron.right")
                    }
                    .font(.body.weight(.semibold))
                }
                .accessibilityLabel("Next section")
            } else {
                Button {
                    markCurrentComplete()
                } label: {
                    Text("Complete")
                        .font(.body.weight(.semibold))
                        .foregroundStyle(.zfTeal)
                }
                .accessibilityLabel("Complete lesson")
            }
        }
        .padding(.horizontal, ZfSpacing.md)
        .padding(.vertical, ZfSpacing.sm)
        .background(.zfSurface)
    }

    private func markCurrentComplete() {
        guard currentSectionIndex < sections.count else { return }
        let section = sections[currentSectionIndex]
        progressStore.markSectionComplete(lessonId: lesson.id, sectionId: section.id)
    }

    private func recordLastAccessed() {
        progressStore.updateLastAccessed(lessonId: lesson.id)
    }
}

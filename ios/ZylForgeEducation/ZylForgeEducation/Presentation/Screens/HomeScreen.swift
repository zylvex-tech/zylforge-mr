import SwiftUI

// MARK: - Home Screen

struct HomeScreen: View {
    @EnvironmentObject var contentRepository: ContentRepository
    @EnvironmentObject var progressStore: LocalProgressStore

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: ZylForgeTheme.spacingLg) {
                    // Welcome header
                    welcomeSection

                    // Continue learning card
                    if let lastLesson = progressStore.progress.lastAccessedLessonId,
                       let lesson = contentRepository.lesson(byId: lastLesson) {
                        continueLearningCard(lesson)
                    }

                    // Learning path overview
                    pathOverviewSection
                }
                .padding(.horizontal, ZylForgeTheme.spacingMd)
                .padding(.top, ZylForgeTheme.spacingMd)
            }
            .background(Color.zfBackground)
            .navigationTitle("ZylForge Education")
        }
    }

    // MARK: - Welcome Section

    private var welcomeSection: some View {
        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingSm) {
            Text("Welcome to ZylForge Education")
                .zfTitle()

            Text("Learn engineering fundamentals through practical, project-based education.")
                .zfCallout()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .zfCard()
    }

    // MARK: - Continue Learning

    private func continueLearningCard(_ lesson: Lesson) -> some View {
        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingSm) {
            Text("Continue Learning")
                .zfHeadline()

            Text(lesson.title)
                .zfBody()

            let progress = progressStore.lessonProgress(
                lessonId: lesson.id,
                totalSections: lesson.sections.count
            )

            ProgressView(value: progress)
                .tint(.zfTeal)

            Text("\(Int(progress * 100))% complete")
                .zfCaption()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .zfCard()
    }

    // MARK: - Path Overview

    private var pathOverviewSection: some View {
        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingSm) {
            Text("Learning Paths")
                .zfHeadline()

            ForEach(contentRepository.allPaths()) { path in
                NavigationLink(destination: LearnScreen()) {
                    HStack {
                        VStack(alignment: .leading, spacing: ZylForgeTheme.spacingXs) {
                            Text(path.title)
                                .zfBody()
                                .foregroundColor(.zfOnBackground)

                            Text(path.description)
                                .zfCaption()
                                .lineLimit(2)
                        }

                        Spacer()

                        Image(systemName: "chevron.right")
                            .foregroundColor(.zfZinc400)
                    }
                    .padding(.vertical, ZylForgeTheme.spacingSm)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .zfCard()
    }
}

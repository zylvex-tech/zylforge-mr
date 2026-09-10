import SwiftUI

struct ProfileScreen: View {
    @EnvironmentObject private var contentRepo: ContentRepository
    @EnvironmentObject private var progressStore: LocalProgressStore
    @State private var showingSettings = false
    @State private var showingResetConfirmation = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: ZfSpacing.lg) {
                    // Header
                    VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                        Text("Profile")
                            .zfLargeTitle()
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, ZfSpacing.md)

                    // Stats cards
                    statsSection
                        .padding(.horizontal, ZfSpacing.md)

                    // Progress by path
                    progressSection
                        .padding(.horizontal, ZfSpacing.md)

                    // Actions
                    actionsSection
                        .padding(.horizontal, ZfSpacing.md)
                }
                .padding(.vertical, ZfSpacing.lg)
            }
            .background(.zfBackground)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showingSettings = true
                    } label: {
                        Image(systemName: "gearshape.fill")
                            .foregroundStyle(.zfTeal)
                    }
                    .accessibilityLabel("Settings")
                }
            }
            .sheet(isPresented: $showingSettings) {
                SettingsScreen()
            }
            .alert("Reset Progress", isPresented: $showingResetConfirmation) {
                Button("Cancel", role: .cancel) {}
                Button("Reset", role: .destructive) {
                    progressStore.reset()
                }
            } message: {
                Text("This will permanently erase all your learning progress. This cannot be undone.")
            }
        }
    }

    // MARK: - Stats Section

    private var statsSection: some View {
        let totalLessons = totalLessonCount()
        let completedLessons = progressStore.progress.completedLessons.count
        let totalSections = totalSectionCount()
        let completedSections = progressStore.progress.completedSections.count

        return HStack(spacing: ZfSpacing.md) {
            statCard(title: "Lessons", value: "\(completedLessons)/\(totalLessons)", icon: "book.fill")
            statCard(title: "Sections", value: "\(completedSections)/\(totalSections)", icon: "doc.text.fill")
            statCard(title: "Quizzes", value: "\(progressStore.progress.quizResults.count)", icon: "questionmark.circle.fill")
        }
    }

    private func statCard(title: String, value: String, icon: String) -> some View {
        VStack(spacing: ZfSpacing.xs) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(.zfTeal)

            Text(value)
                .zfHeadline()

            Text(title)
                .zfCaption2()
                .foregroundStyle(.zfSecondaryLabel)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, ZfSpacing.md)
        .background(.zfSurface)
        .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
    }

    // MARK: - Progress Section

    private var progressSection: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            Text("Learning Paths")
                .zfHeadline()

            ForEach(contentRepo.allPaths(), id: \.id) { path in
                let courses = contentRepo.courses(forPath: path)
                let totalLessons = courses.flatMap { contentRepo.modules(forCourse: $0) }
                    .flatMap { contentRepo.lessons(forModule: $0) }
                let completedCount = totalLessons.filter { progressStore.isLessonComplete($0.id) }.count
                let progress = totalLessons.isEmpty ? 0.0 : Double(completedCount) / Double(totalLessons.count)

                VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                    HStack {
                        Text(path.title)
                            .zfCallout()
                            .fontWeight(.medium)
                        Spacer()
                        Text("\(completedCount)/\(totalLessons.count)")
                            .zfCaption()
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    ProgressView(value: progress)
                        .tint(.zfTeal)
                }
                .padding(ZfSpacing.md)
                .background(.zfSurface)
                .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
            }
        }
    }

    // MARK: - Actions Section

    private var actionsSection: some View {
        VStack(spacing: ZfSpacing.sm) {
            Button(role: .destructive) {
                showingResetConfirmation = true
            } label: {
                HStack {
                    Image(systemName: "arrow.counterclockwise")
                    Text("Reset All Progress")
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, ZfSpacing.sm)
            }
            .buttonStyle(.bordered)
            .tint(.red)

            Text("ZylForge Education v1.0.0")
                .zfCaption2()
                .foregroundStyle(.zfZinc500)
                .frame(maxWidth: .infinity)
                .padding(.top, ZfSpacing.sm)
        }
    }

    // MARK: - Helpers

    private func totalLessonCount() -> Int {
        contentRepo.allPaths().flatMap { path in
            contentRepo.courses(forPath: path).flatMap { course in
                contentRepo.modules(forCourse: course).flatMap { module in
                    contentRepo.lessons(forModule: module)
                }
            }
        }.count
    }

    private func totalSectionCount() -> Int {
        contentRepo.allPaths().flatMap { path in
            contentRepo.courses(forPath: path).flatMap { course in
                contentRepo.modules(forCourse: course).flatMap { module in
                    contentRepo.lessons(forModule: module).flatMap { lesson in
                        lesson.sections
                    }
                }
            }
        }.count
    }
}

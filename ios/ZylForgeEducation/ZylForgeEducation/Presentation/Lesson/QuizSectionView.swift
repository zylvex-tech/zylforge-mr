import SwiftUI

/// Interactive quiz section with scoring and explanations.
struct QuizSectionView: View {
    let quiz: Section.Quiz
    let lessonId: String
    @EnvironmentObject private var progressStore: LocalProgressStore
    @State private var currentQuestionIndex = 0
    @State private var selectedAnswers: [String: String] = [:]
    @State private var showingExplanation = false
    @State private var isSubmitted = false
    @State private var quizComplete = false

    private var questions: [Question] { quiz.questions }
    private var currentQuestion: Question { questions[currentQuestionIndex] }

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.lg) {
            // Quiz header
            HStack {
                Image(systemName: "questionmark.circle.fill")
                    .foregroundStyle(.zfTeal)
                Text(quiz.title)
                    .zfTitle()
            }

            if quizComplete {
                quizResultsView
            } else {
                questionView
            }
        }
    }

    // MARK: - Question View

    private var questionView: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.md) {
            // Progress indicator
            HStack {
                Text("Question \(currentQuestionIndex + 1) of \(questions.count)")
                    .zfCaption()
                    .foregroundStyle(.zfSecondaryLabel)
                Spacer()
                Text("\(currentQuestion.points) pt\(currentQuestion.points == 1 ? "" : "s")")
                    .zfCaption()
                    .foregroundStyle(.zfTeal)
            }

            // Question text
            Text(currentQuestion.text)
                .zfBody()
                .padding(.vertical, ZfSpacing.sm)

            // Options
            if let options = currentQuestion.options {
                VStack(spacing: ZfSpacing.sm) {
                    ForEach(options, id: \.id) { option in
                        optionButton(option)
                    }
                }
            }

            // Explanation (after answering)
            if showingExplanation {
                explanationView
            }

            // Navigation
            HStack {
                if currentQuestionIndex > 0 {
                    Button("Previous") {
                        withAnimation {
                            showingExplanation = false
                            isSubmitted = false
                            currentQuestionIndex -= 1
                        }
                    }
                }

                Spacer()

                if !isSubmitted {
                    Button("Check Answer") {
                        withAnimation {
                            isSubmitted = true
                            showingExplanation = true
                        }
                    }
                    .disabled(selectedAnswers[currentQuestion.id] == nil)
                    .buttonStyle(.borderedProminent)
                    .tint(.zfTeal)
                } else if currentQuestionIndex < questions.count - 1 {
                    Button("Next Question") {
                        withAnimation {
                            showingExplanation = false
                            isSubmitted = false
                            currentQuestionIndex += 1
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(.zfTeal)
                } else {
                    Button("Finish Quiz") {
                        withAnimation {
                            finishQuiz()
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(.zfTeal)
                }
            }
        }
    }

    // MARK: - Option Button

    private func optionButton(_ option: QuestionOption) -> some View {
        let isSelected = selectedAnswers[currentQuestion.id] == option.id
        let isCorrect = option.id == currentQuestion.correctAnswer
        let showResult = isSubmitted

        return Button {
            if !isSubmitted {
                selectedAnswers[currentQuestion.id] = option.id
            }
        } label: {
            HStack {
                Text(option.text)
                    .zfCallout()
                Spacer()
                if showResult {
                    Image(systemName: isCorrect ? "checkmark.circle.fill" : (isSelected ? "xmark.circle.fill" : "circle"))
                        .foregroundStyle(isCorrect ? .green : (isSelected ? .red : .zfSecondaryLabel))
                } else {
                    Image(systemName: isSelected ? "largecircle.fill.circle" : "circle")
                        .foregroundStyle(isSelected ? .zfTeal : .zfSecondaryLabel)
                }
            }
            .padding(ZfSpacing.md)
            .background(optionBackground(isSelected: isSelected, isCorrect: isCorrect, showResult: showResult))
            .clipShape(RoundedRectangle(cornerRadius: ZfRadius.sm))
            .overlay(
                RoundedRectangle(cornerRadius: ZfRadius.sm)
                    .stroke(optionBorder(isSelected: isSelected, isCorrect: isCorrect, showResult: showResult), lineWidth: 1)
            )
        }
        .buttonStyle(.plain)
        .accessibilityLabel(option.text)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    private func optionBackground(isSelected: Bool, isCorrect: Bool, showResult: Bool) -> Color {
        if showResult {
            if isCorrect { return .green.opacity(0.1) }
            if isSelected { return .red.opacity(0.1) }
        }
        return isSelected ? Color.zfTeal.opacity(0.1) : .zfSurface
    }

    private func optionBorder(isSelected: Bool, isCorrect: Bool, showResult: Bool) -> Color {
        if showResult {
            if isCorrect { return .green }
            if isSelected { return .red }
        }
        return isSelected ? .zfTeal : .zfBorder
    }

    // MARK: - Explanation

    private var explanationView: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.sm) {
            HStack {
                Image(systemName: isCurrentCorrect ? "checkmark.seal.fill" : "info.circle.fill")
                    .foregroundStyle(isCurrentCorrect ? .green : .orange)
                Text(isCurrentCorrect ? "Correct!" : "Not quite")
                    .zfHeadline()
            }

            Text(currentQuestion.explanation)
                .zfCallout()
                .foregroundStyle(.zfSecondaryLabel)
        }
        .padding(ZfSpacing.md)
        .background(.zfSurface)
        .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
    }

    private var isCurrentCorrect: Bool {
        selectedAnswers[currentQuestion.id] == currentQuestion.correctAnswer
    }

    // MARK: - Results

    private var quizResultsView: some View {
        let correctCount = questions.filter { q in
            selectedAnswers[q.id] == q.correctAnswer
        }.count
        let totalPoints = questions.reduce(0) { $0 + $1.points }
        let earnedPoints = questions.filter { q in
            selectedAnswers[q.id] == q.correctAnswer
        }.reduce(0) { $0 + $1.points }
        let percentage = totalPoints > 0 ? Double(earnedPoints) / Double(totalPoints) : 0

        return VStack(spacing: ZfSpacing.lg) {
            Image(systemName: percentage >= 0.7 ? "star.fill" : "arrow.clockwise")
                .font(.system(size: 48))
                .foregroundStyle(percentage >= 0.7 ? .zfTeal : .orange)

            Text(percentage >= 0.7 ? "Well done!" : "Keep practicing")
                .zfTitle()

            Text("\(correctCount) of \(questions.count) correct")
                .zfHeadline()

            Text("Score: \(Int(percentage * 100))%")
                .zfBody()
                .foregroundStyle(.zfSecondaryLabel)

            Button("Retry Quiz") {
                withAnimation {
                    selectedAnswers = [:]
                    currentQuestionIndex = 0
                    showingExplanation = false
                    isSubmitted = false
                    quizComplete = false
                }
            }
            .buttonStyle(.borderedProminent)
            .tint(.zfTeal)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, ZfSpacing.xl)
    }

    // MARK: - Finish

    private func finishQuiz() {
        let correctCount = questions.filter { q in
            selectedAnswers[q.id] == q.correctAnswer
        }.count

        let result = QuizResult(
            lessonId: lessonId,
            sectionId: quiz.id,
            totalQuestions: questions.count,
            correctAnswers: correctCount,
            answers: selectedAnswers
        )
        progressStore.recordQuizResult(lessonId: lessonId, sectionId: quiz.id, result: result)
        progressStore.markSectionComplete(lessonId: lessonId, sectionId: quiz.id)
        quizComplete = true
    }
}

// ZylForge Learn — typed lesson section renderer.
//
// Renders LessonSection[] as a composable, interactive learning experience.
// Each section type maps to a specific rendering strategy.
// No raw HTML — only typed content.

import { useState } from "react";
import { Link } from "react-router-dom";
import type { KnowledgeCheckQuestion, Lesson, LessonSection } from "../../domain/learn/learnModel";
import { useLearnProgress } from "../../domain/learn/learnProgressStore";

type Props = {
  lesson: Lesson;
};

export function LessonRenderer({ lesson }: Props) {
  const [currentSection, setCurrentSection] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<Record<string, boolean>>({});
  const [numericValues, setNumericValues] = useState<Record<string, string>>({});

  const completeLessonSection = useLearnProgress((s) => s.completeLessonSection);
  const completeLessonFn = useLearnProgress((s) => s.completeLesson);
  const isLessonCompleted = useLearnProgress((s) => s.isLessonCompleted);

  const section = lesson.sections[currentSection];
  const isLast = currentSection === lesson.sections.length - 1;
  const completed = isLessonCompleted(lesson.id);

  function advanceSection() {
    completeLessonSection(lesson.id, currentSection, lesson.version);
    if (isLast) {
      completeLessonFn(lesson.id, lesson.version);
    } else {
      setCurrentSection(currentSection + 1);
    }
  }

  return (
    <div className="lesson-renderer">
      {/* Progress bar */}
      <div className="lesson-progress">
        <div className="lesson-progress-bar">
          <div
            className="lesson-progress-fill"
            style={{ width: `${((currentSection + 1) / lesson.sections.length) * 100}%` }}
          />
        </div>
        <span className="lesson-progress-text">
          {currentSection + 1} / {lesson.sections.length}
        </span>
      </div>

      {/* Section content */}
      <div className="lesson-section">
        {section && <SectionRenderer
          section={section}
          questionId={undefined}
          quizAnswers={quizAnswers}
          quizSubmitted={quizSubmitted}
          numericValues={numericValues}
          onQuizAnswer={(qId, idx) => setQuizAnswers((prev) => ({ ...prev, [qId]: idx }))}
          onQuizSubmit={(qId) => setQuizSubmitted((prev) => ({ ...prev, [qId]: true }))}
          onNumericChange={(key, val) => setNumericValues((prev) => ({ ...prev, [key]: val }))}
        />}
      </div>

      {/* Navigation */}
      <div className="lesson-nav">
        {currentSection > 0 && (
          <button type="button" className="lesson-nav-btn" onClick={() => setCurrentSection(currentSection - 1)}>
            ← Previous
          </button>
        )}
        <div className="lesson-nav-spacer" />
        {completed && isLast ? (
          <span className="lesson-completed-badge">✓ Completed</span>
        ) : (
          <button type="button" className="lesson-nav-btn primary" onClick={advanceSection}>
            {isLast ? "Complete Lesson" : "Continue →"}
          </button>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section Renderer — maps each LessonSection type to a component
// ---------------------------------------------------------------------------

function SectionRenderer({
  section,
  quizAnswers,
  quizSubmitted,
  numericValues,
  onQuizAnswer,
  onQuizSubmit,
  onNumericChange,
}: {
  section: LessonSection;
  questionId?: string;
  quizAnswers: Record<string, number>;
  quizSubmitted: Record<string, boolean>;
  numericValues: Record<string, string>;
  onQuizAnswer: (questionId: string, index: number) => void;
  onQuizSubmit: (questionId: string) => void;
  onNumericChange: (key: string, value: string) => void;
}) {
  switch (section.type) {
    case "introduction":
      return <div className="section-introduction"><p>{section.content}</p></div>;

    case "learning-objectives":
      return (
        <div className="section-objectives">
          <h3>Learning Objectives</h3>
          <ul>
            {section.objectives.map((obj, i) => (
              <li key={i}>{obj}</li>
            ))}
          </ul>
        </div>
      );

    case "prerequisites":
      return (
        <div className="section-prerequisites">
          <h3>Prerequisites</h3>
          <ul>
            {section.descriptions.map((desc, i) => (
              <li key={i}>{desc}</li>
            ))}
          </ul>
        </div>
      );

    case "theory":
      return (
        <div className="section-theory">
          <h3>Theory</h3>
          <div className="theory-content">{renderMarkdown(section.content)}</div>
          {section.subsections?.map((sub, i) => (
            <div key={i} className="theory-subsection">
              <h4>{sub.title}</h4>
              <div>{renderMarkdown(sub.content)}</div>
            </div>
          ))}
        </div>
      );

    case "equation":
      return (
        <div className="section-equation">
          <div className="equation-display">{section.latex}</div>
          <p className="equation-description">{section.description}</p>
          <table className="equation-variables">
            <thead>
              <tr><th>Symbol</th><th>Meaning</th><th>Unit</th></tr>
            </thead>
            <tbody>
              {section.variables.map((v, i) => (
                <tr key={i}>
                  <td className="equation-symbol">{v.symbol}</td>
                  <td>{v.meaning}</td>
                  <td>{v.unit ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "diagram":
    case "image":
      return (
        <div className={`section-${section.type}`}>
          <div className="media-placeholder" aria-label={section.altText}>
            <span className="media-icon">{section.type === "diagram" ? "📐" : "🖼️"}</span>
            <span>{section.caption}</span>
          </div>
        </div>
      );

    case "video":
      return (
        <div className="section-video">
          <div className="media-placeholder" aria-label={section.caption}>
            <span className="media-icon">🎬</span>
            <span>{section.caption} ({Math.floor(section.durationSeconds / 60)}m {section.durationSeconds % 60}s)</span>
          </div>
        </div>
      );

    case "interactive-3d":
      return (
        <div className="section-interactive-3d">
          <div className="interactive-3d-placeholder">
            <span className="media-icon">🔧</span>
            <span>{section.instruction}</span>
            <Link to="/app/engineering/workbench" className="lesson-workbench-link">
              Open in Engineering Workbench →
            </Link>
          </div>
        </div>
      );

    case "worked-example":
      return (
        <div className="section-worked-example">
          <h3>Worked Example: {section.title}</h3>
          <ol className="worked-steps">
            {section.steps.map((step) => (
              <li key={step.step}>
                <span>{step.content}</span>
                {step.result && <span className="step-result"> → {step.result}</span>}
              </li>
            ))}
          </ol>
          <div className="worked-answer">
            <strong>Answer:</strong> {section.answer}
          </div>
        </div>
      );

    case "guided-calculation":
      return (
        <div className="section-guided-calc">
          <h3>Guided Calculation</h3>
          <p className="calc-problem">{section.problem}</p>
          <div className="calc-steps">
            {section.steps.map((step) => (
              <div key={step.step} className="calc-step">
                <span className="calc-step-label">Step {step.step}:</span>
                <span>{step.prompt}</span>
                <input
                  type="number"
                  className="calc-input"
                  placeholder={step.unit ?? ""}
                  value={numericValues[`${section.type}-${step.step}`] ?? ""}
                  onChange={(e) => onNumericChange(`${section.type}-${step.step}`, e.target.value)}
                />
                {step.unit && <span className="calc-unit">{step.unit}</span>}
                {step.hint && <span className="calc-hint">💡 {step.hint}</span>}
              </div>
            ))}
          </div>
        </div>
      );

    case "engineering-note":
      return (
        <div className={`section-note note-${section.variant}`}>
          <span className="note-icon">
            {section.variant === "warning" ? "⚠️" : section.variant === "tip" ? "💡" : section.variant === "important" ? "❗" : "ℹ️"}
          </span>
          <p>{section.content}</p>
        </div>
      );

    case "safety-note":
      return (
        <div className="section-note note-safety">
          <span className="note-icon">🛡️</span>
          <p><strong>Safety:</strong> {section.content}</p>
        </div>
      );

    case "standards-note":
      return (
        <div className="section-note note-standards">
          <span className="note-icon">📋</span>
          <p>
            {section.content}
            {section.standard && <span className="standards-ref"> ({section.standard})</span>}
          </p>
        </div>
      );

    case "common-mistake":
      return (
        <div className="section-common-mistake">
          <h4>Common Mistake</h4>
          <p className="mistake-wrong">✗ {section.mistake}</p>
          <p className="mistake-correct">✓ {section.correction}</p>
        </div>
      );

    case "knowledge-check":
      return (
        <div className="section-knowledge-check">
          <h3>Knowledge Check</h3>
          {section.questions.map((q) => (
            <KnowledgeCheckQuestionRenderer
              key={q.id}
              question={q}
              selectedAnswer={quizAnswers[q.id]}
              submitted={quizSubmitted[q.id] ?? false}
              onSelect={(idx) => onQuizAnswer(q.id, idx)}
              onSubmit={() => onQuizSubmit(q.id)}
            />
          ))}
        </div>
      );

    case "numeric-exercise":
      return (
        <div className="section-numeric-exercise">
          <h3>Numeric Exercise</h3>
          <p>{section.problem}</p>
          <div className="numeric-input-group">
            <input
              type="number"
              className="numeric-input"
              placeholder="Your answer"
              value={numericValues[section.type] ?? ""}
              onChange={(e) => onNumericChange(section.type, e.target.value)}
            />
            <span className="numeric-unit">{section.unit}</span>
          </div>
          <details className="numeric-hint">
            <summary>Hint</summary>
            <p>{section.hint}</p>
          </details>
          <details className="numeric-solution">
            <summary>Show Solution</summary>
            <p>{section.explanation}</p>
          </details>
        </div>
      );

    case "workbench-task":
      return (
        <div className="section-workbench-task">
          <h3>Engineering Workbench Task</h3>
          <p>{section.instruction}</p>
          {section.kernelValidated && (
            <p className="task-kernel-note">This task is validated by the OCCT kernel — the step passes only when the real geometry matches.</p>
          )}
          <Link to="/app/engineering/workbench" className="lesson-workbench-link">
            Open Engineering Workbench →
          </Link>
        </div>
      );

    case "reflection":
      return (
        <div className="section-reflection">
          <h3>Reflection</h3>
          <p>{section.prompt}</p>
          <textarea className="reflection-input" placeholder="Write your thoughts here..." rows={4} />
        </div>
      );

    case "summary":
      return (
        <div className="section-summary">
          <h3>Summary</h3>
          <p>{section.content}</p>
          {section.takeaways.length > 0 && (
            <div className="takeaways">
              <h4>Key Takeaways</h4>
              <ul>
                {section.takeaways.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );

    case "next-lesson":
      return (
        <div className="section-next-lesson">
          {section.nextLessonId ? (
            <Link to={`/app/learn/lesson/${section.nextLessonId}`} className="next-lesson-link">
              Continue to next lesson →
            </Link>
          ) : (
            <div className="path-complete">
              <span>🎉</span>
              <p>You've completed this learning path!</p>
              <Link to="/app/learn" className="next-lesson-link">
                Back to ZylForge Learn →
              </Link>
            </div>
          )}
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Knowledge Check Question Renderer
// ---------------------------------------------------------------------------

function KnowledgeCheckQuestionRenderer({
  question,
  selectedAnswer,
  submitted,
  onSelect,
  onSubmit,
}: {
  question: KnowledgeCheckQuestion;
  selectedAnswer: number | undefined;
  submitted: boolean;
  onSelect: (index: number) => void;
  onSubmit: () => void;
}) {
  const isCorrect = submitted && selectedAnswer !== undefined && question.correctIndices.includes(selectedAnswer);

  return (
    <div className={`quiz-question ${submitted ? (isCorrect ? "correct" : "incorrect") : ""}`}>
      <p className="quiz-prompt">{question.prompt}</p>
      <div className="quiz-options">
        {question.options.map((opt, i) => (
          <label key={i} className={`quiz-option ${submitted && question.correctIndices.includes(i) ? "correct" : ""} ${submitted && selectedAnswer === i && !question.correctIndices.includes(i) ? "incorrect" : ""}`}>
            <input
              type={question.kind === "multiple-choice" ? "checkbox" : "radio"}
              name={question.id}
              checked={selectedAnswer === i}
              onChange={() => onSelect(i)}
              disabled={submitted}
            />
            <span>{opt}</span>
          </label>
        ))}
      </div>
      {!submitted && selectedAnswer !== undefined && (
        <button type="button" className="quiz-submit" onClick={onSubmit}>
          Check Answer
        </button>
      )}
      {submitted && (
        <div className={`quiz-feedback ${isCorrect ? "correct" : "incorrect"}`}>
          {isCorrect ? "✓ Correct!" : "✗ Incorrect."}
          <p>{question.explanation}</p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Minimal markdown renderer (bold + inline code only — no raw HTML)
// ---------------------------------------------------------------------------

function renderMarkdown(text: string): React.ReactNode {
  // Split on **bold** and `code` patterns, render as JSX.
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**")) {
      parts.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("`")) {
      parts.push(<code key={match.index}>{token.slice(1, -1)}</code>);
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return <>{parts}</>;
}

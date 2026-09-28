import { useEffect, useState, type FormEvent } from "react";
import {
  ASSIST_TIERS,
  tierLabel,
  type AssistTier,
} from "../../domain/education/provenance";
import {
  assignmentStatusLabel,
  useInstitutionAdmin,
} from "../../domain/institutionAdmin";
import { useEducationProgress } from "../../domain/education/progressStore";
import { errorMessage, invokeCommand, isTauriRuntime } from "../../domain/ai/runtime";

// Assignments (student) — EDU-005. The assignment list reads the same local
// roster/assignment store the lecturer's board writes, and the submission flow
// is real: the kernel's model evidence document (`submission_model_document`)
// is signed by the institution key (`submission_attest`) and the resulting
// attestation + document are persisted in this device's education store.
//
// Every failure path is surfaced verbatim — no key, no desktop runtime, or no
// session model all refuse honestly instead of faking a submitted state.

type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

function StudentAssignmentsPanel({ invoke = invokeCommand }: { invoke?: InvokeFn }) {
  const learners = useInstitutionAdmin((s) => s.learners);
  const assignments = useInstitutionAdmin((s) => s.assignments);
  const setAssignmentStatus = useInstitutionAdmin((s) => s.setAssignmentStatus);

  const hydrated = useEducationProgress((s) => s.hydrated);
  const hydrate = useEducationProgress((s) => s.hydrate);
  const submissions = useEducationProgress((s) => s.submissions);
  const submitAssignment = useEducationProgress((s) => s.submitAssignment);
  const deleteSubmission = useEducationProgress((s) => s.deleteSubmission);

  const [learnerId, setLearnerId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [tier, setTier] = useState<AssistTier>("guided");
  const [phase, setPhase] = useState<"idle" | "working">("idle");
  const [error, setError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) void hydrate();
  }, [hydrated, hydrate]);

  const learner = learners.find((l) => l.id === learnerId) ?? null;
  const assignment = assignments.find((a) => a.id === assignmentId) ?? null;
  const visibleSubmissions = learner
    ? submissions.filter((s) => s.learnerId === learner.id)
    : submissions;

  async function onSubmit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    setJustSubmitted(null);
    if (!learner) {
      setError("Select who is submitting first (add learners in User Management).");
      return;
    }
    if (!assignment) {
      setError("Select an assignment to submit against.");
      return;
    }
    setPhase("working");
    try {
      const document = await invoke<string>("submission_model_document");
      const attestation = await invoke<string>("submission_attest", {
        model: document,
        tier,
      });
      submitAssignment({
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        learnerId: learner.id,
        learnerName: learner.name,
        tier,
        document,
        attestation,
      });
      setAssignmentStatus(assignment.id, learner.id, "submitted");
      setJustSubmitted(assignment.id);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setPhase("idle");
    }
  }

  async function copy(kind: "document" | "attestation", value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("Clipboard unavailable — select and copy manually.");
    }
  }

  if (learners.length === 0) {
    return (
      <div className="progress-detail" aria-label="Assignments">
        <div className="empty-state">
          <strong>No learners on this device yet</strong>
          <span>
            A lecturer adds learners in Institution → User Management first; assignments and
            submissions appear after that.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="progress-detail" aria-label="Assignments">
      <section className="screen-section">
        <h2 className="section-title">Submit work</h2>
        {assignments.length === 0 ? (
          <div className="empty-state">
            <strong>No assignments yet</strong>
            <span>
              Assignments are created on the lecturer side (Course Management → Assignments)
              and appear here with their due dates.
            </span>
          </div>
        ) : (
          <form className="education-form" onSubmit={onSubmit}>
            <label className="field-label" htmlFor="submission-learner">
              Submitting as
            </label>
            <select
              id="submission-learner"
              value={learnerId}
              onChange={(event) => setLearnerId(event.target.value)}
            >
              <option value="">Choose a learner…</option>
              {learners.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name} ({entry.role})
                </option>
              ))}
            </select>

            <label className="field-label" htmlFor="submission-assignment">
              Assignment
            </label>
            <select
              id="submission-assignment"
              value={assignmentId}
              onChange={(event) => setAssignmentId(event.target.value)}
            >
              <option value="">Choose an assignment…</option>
              {assignments.map((entry) => {
                const status = learner ? entry.statuses[learner.id] : undefined;
                return (
                  <option key={entry.id} value={entry.id}>
                    {entry.title} — due {new Date(entry.dueUnixMs).toLocaleDateString()}
                    {status ? ` · ${assignmentStatusLabel(status)}` : ""}
                  </option>
                );
              })}
            </select>

            <label className="field-label" htmlFor="submission-tier">
              Assist tier this work was submitted under
            </label>
            <select
              id="submission-tier"
              value={tier}
              onChange={(event) => setTier(event.target.value as AssistTier)}
            >
              {ASSIST_TIERS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label} — {entry.describes}
                </option>
              ))}
            </select>

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="form-actions">
              <button
                type="submit"
                className="btn primary"
                disabled={phase === "working" || !learnerId || !assignmentId}
              >
                {phase === "working" ? "Attesting…" : "Submit with attestation"}
              </button>
            </div>

            <p className="screen-domain">
              {isTauriRuntime()
                ? "Submission runs the real kernel document + institution-key attestation. If no key is available the submission refuses and says so."
                : "Submissions run only in the desktop app — the browser preview cannot reach the kernel."}
            </p>

            {justSubmitted ? (
              <p className="form-success" role="status">
                Submitted — the attested record is stored on this device.
              </p>
            ) : null}
          </form>
        )}
      </section>

      <section className="screen-section">
        <h2 className="section-title">Submission history</h2>
        {visibleSubmissions.length === 0 ? (
          <div className="empty-state">
            <strong>No submissions yet</strong>
            <span>Attested submissions appear here with their model document and attestation.</span>
          </div>
        ) : (
          <div className="course-list" aria-label="Stored submissions">
            {visibleSubmissions.map((submission) => (
              <article
                key={submission.id}
                className="course-card"
                aria-label={`Submission: ${submission.assignmentTitle}`}
              >
                <div className="course-card-head">
                  <h3 className="course-card-title">{submission.assignmentTitle}</h3>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => deleteSubmission(submission.id)}
                  >
                    Delete
                  </button>
                </div>
                <p className="course-card-desc">
                  {submission.learnerName || "Unknown learner"} · {tierLabel(submission.tier as AssistTier)}{" "}
                  tier · submitted {new Date(submission.submittedAt).toLocaleString()}
                </p>
                <div className="course-card-actions">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => void copy("document", submission.document)}
                  >
                    {copied === "document" ? "Copied ✓" : "Copy model document"}
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => void copy("attestation", submission.attestation)}
                  >
                    {copied === "attestation" ? "Copied ✓" : "Copy attestation"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="screen-footnote">
        The model document is produced by the kernel and the attestation is signed by the
        institution key — paste both into Submission Review to evaluate academic integrity.
        All records stay on this device.
      </div>
    </div>
  );
}

export default StudentAssignmentsPanel;

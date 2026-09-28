import { useState, type FormEvent } from "react";
import {
  assignmentStatusLabel,
  useInstitutionAdmin,
  type AssignmentStatus,
} from "../../domain/institutionAdmin";

// Assignments board — the lecturer-side surface for creating assignments and
// tracking per-learner status (assigned → submitted → graded). Extracted from
// the original institution administration screen so the routed app and the
// legacy export edit the same local store.
//
// Status cells advance on click — real writes into the local store, mirrored
// to localStorage. Nothing here talks to a server.

function nextStatus(current: AssignmentStatus | undefined): AssignmentStatus {
  if (current === undefined || current === "graded") return "assigned";
  if (current === "assigned") return "submitted";
  return "graded";
}

export function AssignmentsBoardPanel() {
  const learners = useInstitutionAdmin((s) => s.learners);
  const assignments = useInstitutionAdmin((s) => s.assignments);
  const addAssignment = useInstitutionAdmin((s) => s.addAssignment);
  const removeAssignment = useInstitutionAdmin((s) => s.removeAssignment);
  const setAssignmentStatus = useInstitutionAdmin((s) => s.setAssignmentStatus);

  const [title, setTitle] = useState("");
  const [due, setDue] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().slice(0, 10);
  });

  function onCreate(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!title.trim()) return;
    addAssignment(title, new Date(`${due}T12:00:00`).getTime());
    setTitle("");
  }

  return (
    <section className="screen-section">
      <h2 className="section-title">Assignments</h2>

      <form className="inline-form" onSubmit={onCreate} style={{ marginBottom: 12 }}>
        <input
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Assignment title"
          aria-label="Assignment title"
        />
        <input
          type="date"
          value={due}
          onChange={(event) => setDue(event.target.value)}
          aria-label="Due date"
        />
        <button type="submit" className="btn primary" disabled={!title.trim()}>
          Create assignment
        </button>
      </form>

      {assignments.length === 0 ? (
        <div className="empty-state">
          <strong>No assignments yet</strong>
          <span>
            {learners.length === 0
              ? "Add learners in User Management first, then create an assignment."
              : "Create an assignment, then click a status cell to advance it (assigned → submitted → graded)."}
          </span>
        </div>
      ) : (
        assignments.map((assignment) => (
          <div key={assignment.id} style={{ marginBottom: 16 }}>
            <div className="section-block-head" style={{ padding: "8px 10px" }}>
              <h3 className="section-block-title">{assignment.title}</h3>
              <div className="table-actions">
                <span className="section-block-sub">
                  due {new Date(assignment.dueUnixMs).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  className="table-action-btn"
                  onClick={() => removeAssignment(assignment.id)}
                >
                  Remove
                </button>
              </div>
            </div>
            {learners.length === 0 ? (
              <div className="empty-state">
                <strong>No learners on the roster</strong>
                <span>Add learners in User Management to track this assignment per learner.</span>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Learner</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {learners.map((learner) => {
                      const status = assignment.statuses[learner.id];
                      const pillClass =
                        status === "graded"
                          ? "ok"
                          : status === "submitted"
                            ? "info"
                            : status === "assigned"
                              ? "warn"
                              : "";
                      return (
                        <tr key={learner.id}>
                          <td className="row-title">{learner.name}</td>
                          <td>
                            <button
                              type="button"
                              className={`status-pill ${pillClass}`}
                              onClick={() =>
                                setAssignmentStatus(
                                  assignment.id,
                                  learner.id,
                                  nextStatus(status),
                                )
                              }
                              title="Click to advance: assigned → submitted → graded"
                            >
                              {status
                                ? assignmentStatusLabel(status)
                                : "Not assigned — click to assign"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))
      )}

      <div className="screen-footnote">
        Assignments live on this device only. Students see them on the Assignments screen and
        submit with a real kernel attestation; grading stays a lecturer action on this board.
      </div>
    </section>
  );
}

export default AssignmentsBoardPanel;

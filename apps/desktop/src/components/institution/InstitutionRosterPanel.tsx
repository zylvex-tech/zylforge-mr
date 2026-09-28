import { useState, type FormEvent } from "react";
import {
  LEARNER_ROLES,
  ROLE_LABELS,
  isLearnerRole,
  useInstitutionAdmin,
  type LearnerRole,
} from "../../domain/institutionAdmin";

// Shared institution roster — the working surface behind EDU-011 (user
// directory + role assignment) and EDU-010 (lecturer management). Extracted
// from the original institution administration screen so every routed surface
// edits the same local store instead of a copy.
//
// `roleFilter` narrows the roster (EDU-010 shows lecturers); the add form
// presets the matching role. Everything is device-local — the store footer in
// the parent screen states that plainly.

export function InstitutionRosterPanel({
  roleFilter,
  title = "Users",
}: {
  roleFilter?: LearnerRole;
  title?: string;
}) {
  const learners = useInstitutionAdmin((s) => s.learners);
  const addLearner = useInstitutionAdmin((s) => s.addLearner);
  const removeLearner = useInstitutionAdmin((s) => s.removeLearner);
  const setLearnerRole = useInstitutionAdmin((s) => s.setLearnerRole);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<LearnerRole>(roleFilter ?? "student");

  const visible = roleFilter ? learners.filter((l) => l.role === roleFilter) : learners;

  function onAdd(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!name.trim()) return;
    addLearner(name, email, role);
    setName("");
    setEmail("");
  }

  return (
    <section className="screen-section">
      <h2 className="section-title">{title}</h2>

      <form className="inline-form" onSubmit={onAdd} style={{ marginBottom: 12 }}>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Full name"
          aria-label="Member name"
        />
        <input
          type="text"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="email (local)"
          aria-label="Member email"
        />
        <select
          value={role}
          onChange={(event) => {
            const next = event.target.value;
            if (isLearnerRole(next)) setRole(next);
          }}
          aria-label="Role"
        >
          {LEARNER_ROLES.map((value) => (
            <option key={value} value={value}>
              {ROLE_LABELS[value]}
            </option>
          ))}
        </select>
        <button type="submit" className="btn primary" disabled={!name.trim()}>
          Add {ROLE_LABELS[role].toLowerCase()}
        </button>
      </form>

      {visible.length === 0 ? (
        <div className="empty-state">
          <strong>{roleFilter ? `No ${roleFilter}s yet` : "No users yet"}</strong>
          <span>
            {roleFilter
              ? `Add a ${roleFilter} above to build the local roster.`
              : "Add a user above to build the local roster."}
          </span>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Added</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((learner) => (
                <tr key={learner.id}>
                  <td className="row-title">{learner.name}</td>
                  <td className="mono-cell">{learner.email}</td>
                  <td>
                    <select
                      value={learner.role}
                      onChange={(event) => {
                        const next = event.target.value;
                        if (isLearnerRole(next)) setLearnerRole(learner.id, next);
                      }}
                      aria-label={`Role of ${learner.name}`}
                    >
                      {LEARNER_ROLES.map((value) => (
                        <option key={value} value={value}>
                          {ROLE_LABELS[value]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="mono-cell">{new Date(learner.addedAt).toLocaleDateString()}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="table-action-btn"
                        onClick={() => removeLearner(learner.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="screen-footnote">
        The roster is stored on this device only (local administration) — there is no hosted
        directory, and no cross-device sync is claimed.
      </div>
    </section>
  );
}

export default InstitutionRosterPanel;

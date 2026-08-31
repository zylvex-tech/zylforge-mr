// Local institution administration — real, local-first. A small zustand store
// backed by localStorage models learners and their assignment statuses. No
// server claims are made anywhere in this module; the data lives on this
// device only.
import { create } from "zustand";

export type Learner = {
  id: string;
  name: string;
  email: string;
  addedAt: number;
};

export type AssignmentStatus = "assigned" | "submitted" | "graded";

export type Assignment = {
  id: string;
  title: string;
  dueUnixMs: number;
  /** learnerId → status; absent = not yet assigned to that learner */
  statuses: Record<string, AssignmentStatus>;
};

type InstitutionAdminState = {
  learners: Learner[];
  assignments: Assignment[];
  addLearner: (name: string, email: string) => Learner;
  removeLearner: (learnerId: string) => void;
  addAssignment: (title: string, dueUnixMs: number) => Assignment;
  removeAssignment: (assignmentId: string) => void;
  setAssignmentStatus: (assignmentId: string, learnerId: string, status: AssignmentStatus) => void;
  reset: () => void;
};

const STORAGE_KEY = "zylforge-institution-admin";
const MAX_LEARNERS = 500;
const MAX_ASSIGNMENTS = 200;

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadPersisted(): Pick<InstitutionAdminState, "learners" | "assignments"> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { learners: [], assignments: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { learners: [], assignments: [] };
    const value = parsed as Partial<Record<"learners" | "assignments", unknown>>;
    const learners = Array.isArray(value.learners)
      ? value.learners.filter((l): l is Learner => {
          if (!l || typeof l !== "object") return false;
          const item = l as Partial<Learner>;
          return typeof item.id === "string" && typeof item.name === "string" && typeof item.email === "string";
        })
      : [];
    const assignments = Array.isArray(value.assignments)
      ? value.assignments.filter((a): a is Assignment => {
          if (!a || typeof a !== "object") return false;
          const item = a as Partial<Assignment>;
          return typeof item.id === "string" && typeof item.title === "string" && typeof item.dueUnixMs === "number" && !!item.statuses && typeof item.statuses === "object";
        })
      : [];
    return { learners: learners.slice(0, MAX_LEARNERS), assignments: assignments.slice(0, MAX_ASSIGNMENTS) };
  } catch {
    return { learners: [], assignments: [] };
  }
}

function persist(state: Pick<InstitutionAdminState, "learners" | "assignments">): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ learners: state.learners, assignments: state.assignments }));
  } catch {
    // private mode — in-memory state remains authoritative for the session
  }
}

const persisted = loadPersisted();

export const useInstitutionAdmin = create<InstitutionAdminState>((set) => ({
  learners: persisted.learners,
  assignments: persisted.assignments,

  addLearner: (name, email) => {
    const learner: Learner = {
      id: newId("learner"),
      name: name.trim() || "Unnamed learner",
      email: email.trim() || "local@learner",
      addedAt: Date.now(),
    };
    set((state) => {
      const learners = [learner, ...state.learners].slice(0, MAX_LEARNERS);
      const next = { learners, assignments: state.assignments };
      persist(next);
      return next;
    });
    return learner;
  },

  removeLearner: (learnerId) => {
    set((state) => {
      const learners = state.learners.filter((l) => l.id !== learnerId);
      const assignments = state.assignments.map((a) => {
        if (!(learnerId in a.statuses)) return a;
        const statuses = { ...a.statuses };
        delete statuses[learnerId];
        return { ...a, statuses };
      });
      const next = { learners, assignments };
      persist(next);
      return next;
    });
  },

  addAssignment: (title, dueUnixMs) => {
    const assignment: Assignment = { id: newId("assignment"), title: title.trim() || "Untitled assignment", dueUnixMs, statuses: {} };
    set((state) => {
      const assignments = [assignment, ...state.assignments].slice(0, MAX_ASSIGNMENTS);
      const next = { learners: state.learners, assignments };
      persist(next);
      return next;
    });
    return assignment;
  },

  removeAssignment: (assignmentId) => {
    set((state) => {
      const assignments = state.assignments.filter((a) => a.id !== assignmentId);
      const next = { learners: state.learners, assignments };
      persist(next);
      return next;
    });
  },

  setAssignmentStatus: (assignmentId, learnerId, status) => {
    set((state) => {
      const assignments = state.assignments.map((a) =>
        a.id === assignmentId ? { ...a, statuses: { ...a.statuses, [learnerId]: status } } : a,
      );
      const next = { learners: state.learners, assignments };
      persist(next);
      return next;
    });
  },

  reset: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ learners: [], assignments: [] });
  },
}));

export function assignmentStatusLabel(status: AssignmentStatus): string {
  switch (status) {
    case "assigned":
      return "Assigned";
    case "submitted":
      return "Submitted";
    case "graded":
      return "Graded";
  }
}

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  MAX_SUBMISSION_DOCUMENT_CHARS,
  parseEducationProgress,
  serializeEducationProgress,
  useEducationProgress,
  type AuthoredCourse,
  type AuthoredLesson,
} from "./progressStore";

// The authored-content extension of the education document: courses (EDU-008),
// lessons (EDU-009) and submissions (EDU-005) are additive fields written by
// the SAME single writer as learner progress, so no save can drop another
// slice. Corrupt entries must be dropped individually, never crash a load.

const EMPTY_DOC = {
  schema_version: 1,
  completed_module_ids: [],
  passed_task_ids: [],
  badges: [],
};

function seedStore(courses: AuthoredCourse[] = [], lessons: AuthoredLesson[] = []) {
  useEducationProgress.setState({
    completedModuleIds: [],
    passedTaskIds: [],
    badges: [],
    courses,
    lessons,
    submissions: [],
    hydrated: true,
  });
}

beforeEach(() => seedStore());
afterEach(() => {
  useEducationProgress.setState({
    completedModuleIds: [],
    passedTaskIds: [],
    badges: [],
    courses: [],
    lessons: [],
    submissions: [],
    hydrated: false,
  });
});

describe("education document — authored content round-trip", () => {
  it("round-trips courses, lessons and submissions through the wire shape", () => {
    const doc = {
      ...EMPTY_DOC,
      courses: [
        {
          id: "course-1",
          name: "Intro CAD",
          description: "First course",
          module_ids: ["cad-sketching-primitives"],
          created_at: "2026-09-25T10:00:00.000Z",
        },
      ],
      lessons: [
        {
          id: "lesson-1",
          title: "Sketch basics",
          course_id: "course-1",
          steps: [
            { kind: "module", module_id: "cad-sketching-primitives" },
            { kind: "note", text: "Draw a rectangle" },
          ],
          created_at: "2026-09-25T10:05:00.000Z",
        },
      ],
      submissions: [
        {
          id: "sub-1",
          assignment_id: "a-1",
          assignment_title: "Bracket",
          learner_id: "l-1",
          learner_name: "Ada",
          tier: "guided",
          document: '{"model":"v3"}',
          attestation: '{"mac":"abc"}',
          submitted_at: "2026-09-25T11:00:00.000Z",
        },
      ],
    };
    const parsed = parseEducationProgress(JSON.stringify(doc));
    expect(parsed.courses).toHaveLength(1);
    expect(parsed.lessons[0].steps).toEqual([
      { kind: "module", moduleId: "cad-sketching-primitives" },
      { kind: "note", text: "Draw a rectangle" },
    ]);
    expect(parsed.submissions[0].attestation).toBe('{"mac":"abc"}');

    const reparsed = parseEducationProgress(serializeEducationProgress(parsed));
    expect(reparsed.courses).toEqual(parsed.courses);
    expect(reparsed.lessons).toEqual(parsed.lessons);
    expect(reparsed.submissions).toEqual(parsed.submissions);
  });

  it("drops corrupt entries without losing the valid ones", () => {
    const doc = {
      ...EMPTY_DOC,
      courses: [
        { id: "ok-1", name: "Valid", description: "", module_ids: [], created_at: "" },
        { name: "missing id" },
        { id: "ok-2", name: "  ", description: "", module_ids: [], created_at: "" },
        "not-an-object",
      ],
      lessons: [
        {
          id: "l-ok",
          title: "Valid lesson",
          course_id: "",
          steps: [{ kind: "module", module_id: "m-1" }, { kind: "bogus" }, "junk"],
          created_at: "",
        },
        { title: "no id" },
      ],
      submissions: [
        { id: "s-ok", assignment_id: "a", document: "d", attestation: "t" },
        { id: "s-bad", assignment_id: "a", document: "", attestation: "t" },
      ],
    };
    const parsed = parseEducationProgress(JSON.stringify(doc));
    expect(parsed.courses.map((c) => c.id)).toEqual(["ok-1"]);
    expect(parsed.lessons).toHaveLength(1);
    // Only the valid step survived; bogus steps are dropped individually.
    expect(parsed.lessons[0].steps).toEqual([{ kind: "module", moduleId: "m-1" }]);
    expect(parsed.submissions.map((s) => s.id)).toEqual(["s-ok"]);
  });

  it("treats an absent course_id as a free-standing lesson", () => {
    const doc = {
      ...EMPTY_DOC,
      lessons: [{ id: "l-1", title: "T", steps: [] }],
    };
    const parsed = parseEducationProgress(JSON.stringify(doc));
    expect(parsed.lessons[0].courseId).toBeNull();
  });
});

describe("store actions — course/lesson/submission CRUD", () => {
  it("creates a course with deduplicated module refs and rejects empty names", () => {
    const store = useEducationProgress.getState();
    expect(() => store.createCourse({ name: "   ", description: "", moduleIds: [] })).toThrow(
      /name is required/i,
    );
    const id = store.createCourse({
      name: " Intro CAD ",
      description: "First course",
      moduleIds: ["m-1", "m-1", "m-2"],
    });
    const course = useEducationProgress.getState().courses.find((c) => c.id === id);
    expect(course?.name).toBe("Intro CAD");
    expect(course?.moduleIds).toEqual(["m-1", "m-2"]);
  });

  it("updates a course's name and module set, rejecting an emptied name", () => {
    const store = useEducationProgress.getState();
    const id = store.createCourse({ name: "Old", description: "d", moduleIds: ["m-1"] });
    store.updateCourse(id, { name: " Renamed ", moduleIds: ["m-2", "m-3"] });
    let course = useEducationProgress.getState().courses[0];
    expect(course.name).toBe("Renamed");
    expect(course.moduleIds).toEqual(["m-2", "m-3"]);
    expect(() => store.updateCourse(id, { name: "   " })).toThrow(/name is required/i);
    expect(() => store.updateCourse("missing", { name: "X" })).not.toThrow();
    course = useEducationProgress.getState().courses[0];
    expect(course.name).toBe("Renamed");
  });

  it("detaches lessons when their course is deleted (no dangling ref)", () => {
    const store = useEducationProgress.getState();
    const courseId = store.createCourse({ name: "C1", description: "", moduleIds: [] });
    store.createLesson({ title: "L1", courseId, steps: [{ kind: "note", text: "Read first" }] });
    store.deleteCourse(courseId);
    const state = useEducationProgress.getState();
    expect(state.courses).toHaveLength(0);
    expect(state.lessons).toHaveLength(1);
    expect(state.lessons[0].courseId).toBeNull();
  });

  it("creates and deletes lessons; empty titles are rejected", () => {
    const store = useEducationProgress.getState();
    expect(() => store.createLesson({ title: "", courseId: null, steps: [] })).toThrow(
      /title is required/i,
    );
    const id = store.createLesson({
      title: "Sketch basics",
      courseId: null,
      steps: [{ kind: "note", text: "Draw" }],
    });
    expect(useEducationProgress.getState().lessons).toHaveLength(1);
    store.deleteLesson(id);
    expect(useEducationProgress.getState().lessons).toHaveLength(0);
    // Deleting an unknown id is a no-op, not a crash.
    store.deleteLesson("missing");
    expect(useEducationProgress.getState().lessons).toHaveLength(0);
  });

  it("stores an attested submission and refuses oversized documents", () => {
    const store = useEducationProgress.getState();
    expect(() =>
      store.submitAssignment({
        assignmentId: "",
        assignmentTitle: "A",
        learnerId: "l",
        learnerName: "L",
        tier: "guided",
        document: "{}",
        attestation: "{}",
      }),
    ).toThrow(/assignment is required/i);
    expect(() =>
      store.submitAssignment({
        assignmentId: "a-1",
        assignmentTitle: "A",
        learnerId: "l",
        learnerName: "L",
        tier: "guided",
        document: "x".repeat(MAX_SUBMISSION_DOCUMENT_CHARS + 1),
        attestation: "{}",
      }),
    ).toThrow(/too large/i);

    const id = store.submitAssignment({
      assignmentId: "a-1",
      assignmentTitle: "Bracket",
      learnerId: "l-1",
      learnerName: "Ada",
      tier: "guided",
      document: '{"model":"v3"}',
      attestation: '{"mac":"abc"}',
    });
    const state = useEducationProgress.getState();
    expect(state.submissions).toHaveLength(1);
    expect(state.submissions[0].id).toBe(id);
    state.submissions.forEach((s) => expect(s.id).not.toBe(""));

    store.deleteSubmission(id);
    expect(useEducationProgress.getState().submissions).toHaveLength(0);
  });

  it("keeps learner progress intact across authored-content mutations", () => {
    useEducationProgress.setState({
      completedModuleIds: ["cad-sketching-primitives"],
      passedTaskIds: ["cad-sketching-primitives:extrusion"],
      badges: ["cad-modeler", "kernel-operator"],
    });
    const store = useEducationProgress.getState();
    store.createCourse({ name: "C", description: "", moduleIds: [] });
    store.createLesson({ title: "L", courseId: null, steps: [{ kind: "note", text: "Step" }] });
    const state = useEducationProgress.getState();
    expect(state.completedModuleIds).toEqual(["cad-sketching-primitives"]);
    expect(state.badges).toContain("kernel-operator");
  });
});

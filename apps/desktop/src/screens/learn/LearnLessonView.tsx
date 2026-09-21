// ZylForge Learn — lesson view page.
//
// Loads a lesson by ID from the Learn content catalog and renders it
// with the typed LessonRenderer.

import { useParams } from "react-router-dom";
import { mdfLessonById, mdfModuleById, mdfCourseById } from "../../domain/learn/content/mechanicalDesignFoundations";
import { LessonRenderer } from "../../components/learn/LessonRenderer";

function LearnLessonView() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const lesson = lessonId ? mdfLessonById(lessonId) : undefined;

  if (!lesson) {
    return (
      <div className="learn-error">
        <h1>Lesson not found</h1>
        <p>The requested lesson does not exist.</p>
      </div>
    );
  }

  const mod = mdfModuleById(lesson.moduleId);
  const course = mod ? mdfCourseById(mod.courseId) : undefined;

  return (
    <div className="learn-lesson-view">
      <header className="lesson-header">
        {course && <span className="lesson-breadcrumb">{course.title}</span>}
        {mod && <span className="lesson-breadcrumb">› {mod.title}</span>}
        <h1 className="lesson-title">{lesson.title}</h1>
        <span className="lesson-meta">~{lesson.estimatedMinutes} min</span>
      </header>
      <LessonRenderer lesson={lesson} />
    </div>
  );
}

export default LearnLessonView;

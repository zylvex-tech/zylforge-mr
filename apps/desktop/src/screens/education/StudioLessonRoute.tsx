// StudioLessonRoute — per-lesson route for the Learning Studio (Wave I-2.1).
//
// /app/education/lesson/:lessonId resolves the lesson from the STUDIO catalog
// (the same ids institutions assign). An unknown id is an honest not-found —
// never a fallback to a different lesson.

import { Link, useParams } from "react-router-dom";
import { studioLessonById } from "../../domain/learn/lessonCatalog";
import { LessonStudio } from "../../components/education/LessonStudio";

function StudioLessonRoute() {
  const { lessonId } = useParams();
  const lesson = lessonId ? studioLessonById(lessonId) : undefined;

  if (!lesson) {
    return (
      <div className="learning-experience">
        <header className="learning-hero">
          <div>
            <h1 className="screen-title">Lesson not found</h1>
            <p className="screen-domain">The requested lesson is not in the Studio catalog.</p>
          </div>
        </header>
        <p className="screen-intro">
          Requested id: <code>{lessonId ?? "(none)"}</code>. Choose a lesson from the
          catalog instead — ids are stable and assignment-safe.
        </p>
        <Link className="primary-cta" to="/app/education">
          Back to the lesson catalog →
        </Link>
      </div>
    );
  }

  return (
    <div className="learning-experience">
      <header className="learning-hero">
        <div>
          <h1 className="screen-title">Learning Studio</h1>
          <p className="screen-domain">{lesson.title}</p>
        </div>
        <Link className="primary-cta" to="/app/education">
          All lessons
        </Link>
      </header>
      <LessonStudio lesson={lesson} />
    </div>
  );
}

export default StudioLessonRoute;

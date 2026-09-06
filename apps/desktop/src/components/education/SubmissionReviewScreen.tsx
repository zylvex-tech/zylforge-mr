import { invoke } from "@tauri-apps/api/core";
import SubmissionReview from "./SubmissionReview";

// Route host for the lecturer's submission review surface. The panel takes `invoke`
// as a prop so it is testable without a Tauri runtime; this wrapper is the only
// place that binds real IPC.
export default function SubmissionReviewScreen() {
  return <SubmissionReview invoke={invoke} />;
}

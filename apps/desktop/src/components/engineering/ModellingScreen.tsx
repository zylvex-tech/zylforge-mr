import { invoke } from "@tauri-apps/api/core";
import ModellingPanel from "./ModellingPanel";

// Route host for the modelling panel.
//
// The panel takes `invoke` as a prop so it is testable without a Tauri runtime;
// this thin wrapper is the only place that binds the real IPC. In a browser preview
// the Tauri invoke rejects, and the panel renders the kernel's refusal honestly
// rather than pretending an operation succeeded.
export default function ModellingScreen() {
  return <ModellingPanel invoke={invoke} />;
}

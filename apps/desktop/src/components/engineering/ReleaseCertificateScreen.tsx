import { invoke } from "@tauri-apps/api/core";
import ReleaseCertificatePanel from "./ReleaseCertificatePanel";

// Route host for the release certificate panel. The panel takes `invoke` as a prop
// so it is testable without a Tauri runtime; this wrapper binds real IPC.
export default function ReleaseCertificateScreen() {
  return <ReleaseCertificatePanel invoke={invoke} />;
}

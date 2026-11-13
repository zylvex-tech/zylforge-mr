import { useEffect, useMemo, useState } from "react";
import { useAppVersion } from "../../hooks/useAppVersion";
import { useProviderConfigStore } from "../../domain/ai/providerConfig";
import SectionBanner from "../media/SectionBanner";

// Diagnostics (Step 5): every line on this page comes from a REAL probe —
// the app version IPC, the same kernel status call the status bar uses, and
// the provider config store's live capability report. Nothing is asserted
// that was not measured in this session. The Copy-report button assembles
// exactly what the page shows, so a user filing a problem ships facts, not
// impressions. In the browser build the kernel line says so honestly.

type Probe =
  | { state: "loading"; label: string }
  | { state: "value"; label: string; value: string; ok: boolean }
  | { state: "unavailable"; label: string; reason: string };

function shortOs(): string {
  const ua = navigator.userAgent;
  if (ua.includes("Windows NT 10")) return "Windows 10+";
  if (ua.includes("Windows")) return "Windows";
  if (ua.includes("Macintosh")) return "macOS";
  if (ua.includes("Linux")) return "Linux";
  return ua.split("(")[1]?.split(")")[0] ?? "Unknown";
}

function Diagnostics() {
  const version = useAppVersion();
  const providers = useProviderConfigStore();
  const [kernelProbe, setKernelProbe] = useState<Probe>({ state: "loading", label: "Geometry kernel" });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void providers.load();
    void providers.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    import("@tauri-apps/api/core")
      .then(({ invoke }) => invoke<string>("get_kernel_status"))
      .then((status) => {
        if (alive) setKernelProbe({ state: "value", label: "Geometry kernel", value: status, ok: !/error|fail/i.test(status) });
      })
      .catch(() => {
        if (alive)
          setKernelProbe({
            state: "unavailable",
            label: "Geometry kernel",
            reason: "not reachable in this context (browser build has no kernel IPC)",
          });
      });
    return () => {
      alive = false;
    };
  }, []);

  const configured = providers.configs.length;
  const ready = providers.report?.providers.filter((p) => p.ready).length ?? null;
  const providerProbe: Probe =
    providers.reportStatus === "error"
      ? { state: "unavailable", label: "AI providers", reason: providers.lastError ?? "status check failed" }
      : { state: "value", label: "AI providers", value: `${configured} configured, ${ready ?? "…"} ready`, ok: (ready ?? 0) > 0 };

  const rows: Probe[] = useMemo(
    () => [
      { state: "value", label: "ZylForge version", value: `v${version}`, ok: true },
      kernelProbe,
      providerProbe,
      { state: "value", label: "Runtime", value: shortOs(), ok: true },
    ],
    [version, kernelProbe, providerProbe],
  );

  const reportText = () =>
    [
      "ZylForge diagnostics report",
      `Generated: ${new Date().toISOString()}`,
      "",
      ...rows.map((r) => {
        if (r.state === "value") return `${r.label}: ${r.value}`;
        if (r.state === "unavailable") return `${r.label}: NOT AVAILABLE — ${r.reason}`;
        return `${r.label}: (checking…)`;
      }),
    ].join("\n");

  async function copyReport(): Promise<void> {
    try {
      await navigator.clipboard.writeText(reportText());
      setCopied(true);
    } catch {
      setCopied(false);
    }
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-diagnostics" />
        <h1>Diagnostics</h1>
        <p className="help-subtitle">Live system status — probed on this page view</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>System status</h2>
          <table className="help-table">
            <tbody data-testid="diagnostics-rows">
              {rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  {row.state === "value" && (
                    <td className={row.ok ? "status-live" : "status-implemented"}>{row.value}</td>
                  )}
                  {row.state === "unavailable" && (
                    <td className="status-not-connected">NOT AVAILABLE — {row.reason}</td>
                  )}
                  {row.state === "loading" && <td className="status-planned">checking…</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn" onClick={() => void copyReport()}>
              {copied ? "Report copied to clipboard" : "Copy diagnostics report"}
            </button>
            <p className="help-note" style={{ marginTop: 8 }}>
              The report contains only the facts above — version, kernel status, provider
              readiness, and the runtime OS. No secrets, no model keys, no file paths.
            </p>
          </div>
        </section>
        <section className="help-section">
          <h2>Where to send it</h2>
          <p>
            Paste the copied report into a problem report (Report a Problem in the Help menu).
            The kernel line is the same signal the status bar shows; if it reports an error,
            include the exact wording.
          </p>
        </section>
      </div>
    </div>
  );
}

export default Diagnostics;

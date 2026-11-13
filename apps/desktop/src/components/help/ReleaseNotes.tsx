import { RELEASE_NOTES } from "../../domain/generatedReleaseNotes";
import { useAppVersion } from "../../hooks/useAppVersion";
import SectionBanner from "../media/SectionBanner";

// Release Notes (Step 5): v0.1.0 content is DERIVED from the repository's
// real git history (generatedReleaseNotes.ts, produced by
// scripts/gen-release-notes.mjs from commit subjects — noise filtered). The
// page never claims a feature that is not a real merged commit; the FULL
// lists are in the collapsible sections so the headline stays readable.

const FEATURE_ORDER: Array<{ match: RegExp; label: string }> = [
  { match: /approval|gate|ledger/i, label: "Approval-gated execution" },
  { match: /geometry|kernel|occt|modelling|extrude|sketch|datum/i, label: "Geometry & modelling" },
  { match: /\bai\b|provider|stt|voice|chat|charter/i, label: "AI Engineer & voice" },
  { match: /education|lesson|course|institution|license/i, label: "Education & licensing" },
  { match: /truth|evidence|verifier|certificate/i, label: "Truth system & verification" },
  { match: /media|brand|help|docs|ui|viewport|menu|palette|shortcut/i, label: "Interface & documentation" },
  { match: /security|secret|ssrf|scan/i, label: "Security hardening" },
];

function groupFeatures(): Array<{ label: string; items: string[] }> {
  const groups = new Map<string, string[]>();
  const other: string[] = [];
  for (const subject of RELEASE_NOTES.featureSubjects) {
    const hit = FEATURE_ORDER.find((f) => f.match.test(subject));
    if (hit) {
      const list = groups.get(hit.label) ?? [];
      list.push(subject);
      groups.set(hit.label, list);
    } else {
      other.push(subject);
    }
  }
  const out = FEATURE_ORDER.filter((f) => groups.has(f.label)).map((f) => ({
    label: f.label,
    items: groups.get(f.label) as string[],
  }));
  if (other.length > 0) out.push({ label: "Other features", items: other });
  return out;
}

function ReleaseNotes() {
  const version = useAppVersion();
  const data = RELEASE_NOTES;
  const groups = groupFeatures();

  return (
    <div className="help-page">
      <div className="help-header">
          <SectionBanner id="section-release-notes" />
        <h1>Release Notes</h1>
        <p className="help-subtitle">Version history and changes</p>
      </div>
      <div className="help-content">
        <section className="help-section">
          <h2>v{data.version} — initial release {version ? "" : ""}</h2>
          <div className="help-card">
            <p>
              First packaged release of ZylForge Engineering OS. Built from{" "}
              <strong>{data.totalCommits} commits</strong> of development (
              {new Date(data.since).toLocaleDateString()} –{" "}
              {new Date(data.until).toLocaleDateString()}), including{" "}
              <strong>{data.fixSubjects.length} fixes</strong> and{" "}
              <strong>{data.featureSubjects.length} features</strong>. The headline areas
              below are groups of those real commits; the full lists are attached.
            </p>
            <ul className="help-list">
              {groups.map((group) => (
                <li key={group.label}>
                  <strong>{group.label}</strong> — {group.items.length} feature
                  {group.items.length === 1 ? "" : "s"}
                </li>
              ))}
            </ul>
            <details>
              <summary>Full feature history ({data.featureSubjects.length} commits)</summary>
              <ul className="help-list" data-testid="feature-history">
                {data.featureSubjects.map((subject) => (
                  <li key={subject}>{subject}</li>
                ))}
              </ul>
            </details>
            <details>
              <summary>Full fix history ({data.fixSubjects.length} commits)</summary>
              <ul className="help-list" data-testid="fix-history">
                {data.fixSubjects.map((subject) => (
                  <li key={subject}>{subject}</li>
                ))}
              </ul>
            </details>
          </div>
        </section>
        <div className="help-note">
          <p>
            Derived from the repository git history at generation time — see
            <code className="help-inline-code"> scripts/gen-release-notes.mjs</code>. Later
            releases will add their own sections here as they ship.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ReleaseNotes;

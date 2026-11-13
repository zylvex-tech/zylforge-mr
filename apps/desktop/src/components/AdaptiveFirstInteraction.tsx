import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import MediaImage from "./media/MediaImage";
import HeroMedia from "./media/HeroMedia";
import { useAuthentication } from "../contexts/AuthenticationContext";
import { useExperience } from "../contexts/ExperienceContext";
import { useInstitutionalContext } from "../contexts/InstitutionalContext";
import { useIntent } from "../contexts/IntentContext";
import { useRole } from "../contexts/RoleContext";
import { useTheme } from "../contexts/ThemeContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import {
  EXPERIENCE_OPTIONS,
  INTENT_OPTIONS,
  ORGANISATION_OPTIONS,
  ROLE_OPTIONS,
  WORKSPACE_OPTIONS,
  type DiscoveryOption,
  type DiscoveryRoleOrGuest,
  type ExperienceLevel,
  type FirstInteractionRecord,
  type IntentId,
  type OrganisationContextId,
  type WorkspaceTypeId,
  clearFirstInteractionRecord,
  organisationContextToInstitutionalContext,
  readFirstInteractionRecord,
  resolveDestination,
  roleIdToUserRole,
  writeFirstInteractionRecord,
} from "../domain/firstInteraction";
import {
  THEME_METADATA,
} from "../contexts/ThemeContext";

import "./AdaptiveFirstInteraction.css";

// ZylForge Adaptive First Interaction.
//
// This is an ORCHESTRATION-level flow. It owns the presentation sequence and the
// discovery record (for resume/diagnostics). Every durable value it gathers is
// written into the single context that owns it, preserving:
//
//   USER != ROLE != CAPABILITY != EXPERIENCE != ORGANISATION != WORKSPACE
//   THEME != EXPERIENCE / ROLE / CAPABILITY / WORKSPACE / CONTEXT / AUTH
//
// Theme is displayed and selectable as an independent preference — this flow
// NEVER assigns a theme from role/context.

type Step = "intent" | "experience" | "role" | "organisation" | "workspace" | "result";

const STEP_ORDER: Step[] = ["intent", "experience", "role", "organisation", "workspace", "result"];

const FIRST_INTERACTION_TITLES: Record<Step, { heading: string; subtitle: string }> = {
  intent: { heading: "What brings you to ZylForge?", subtitle: "Tell ZylForge what you want to do — no engineering vocabulary needed." },
  experience: { heading: "How should ZylForge speak to you?", subtitle: "This changes how much detail you see. It never changes what you are allowed to do." },
  role: { heading: "Which kind of work fits you right now?", subtitle: "A role describes your work — it is not your permission level." },
  organisation: { heading: "What kind of place do you work or learn in?", subtitle: "ZylForge adapts to a context, not to a named institution." },
  workspace: { heading: "Which workspace do you want to enter?", subtitle: "A workspace is where your work lives. You can belong to more than one." },
  result: { heading: "You're set up.", subtitle: "Here is where ZylForge is taking you." },
};

function AdaptiveFirstInteraction() {
  const navigate = useNavigate();
  const { intent, setIntent } = useIntent();
  const { experience, setExperienceLevel, completeOnboarding } = useExperience();
  const { authentication } = useAuthentication();
  const { setInstitutionalContext } = useInstitutionalContext();
  const { setCurrentRole } = useRole();
  const { setWorkspaceRequirement } = useWorkspace();
  const { theme, setTheme, themes } = useTheme();

  // The orchestration-owned record. It is read from the resume artifact once and
  // written back on every meaningful change so a refresh never loses the flow.
  const [record, setRecord] = useState<FirstInteractionRecord>(() => {
    const restored = readFirstInteractionRecord();
    if (restored) return restored;
    return {
      intent,
      experience: experience.mode as ExperienceLevel,
      // A brand-new user has not told ZylForge their role yet, so they are a
      // guest until they choose. Authentication state is read-only here and
      // never changes this default.
      role: "guest",
      organisationContext: null,
      workspaceType: null,
      completed: experience.onboardingCompleted,
    };
  });

  const [step, setStep] = useState<Step>(() => {
    if (!record.intent) return "intent";
    if (record.role === "guest") return "role";
    if (record.completed) return "result";
    if (!record.organisationContext) return "organisation";
    if (!record.workspaceType) return "workspace";
    return "result";
  });

  const stepIndex = STEP_ORDER.indexOf(step);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A write-through helper: persists record and keeps the discovery artifact in
  // sync. Durable values are also dispatched to their owners by the callers.
  const commit = useCallback(
    (next: FirstInteractionRecord) => {
      setRecord(next);
      writeFirstInteractionRecord(next);
    },
    [],
  );

  // Announce the step heading to screen readers when the step changes.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  // A first-time user lands on intent. A returning (resumed) user lands on the
  // step matching what they already told ZylForge.
  useEffect(() => {
    if (record.intent !== intent && record.intent !== null) {
      setIntent(record.intent);
    }
  }, [record.intent, intent, setIntent]);

  const complete = useCallback(
    (final: FirstInteractionRecord) => {
      const destination = resolveDestination(final);

      // Persist each durable value into its single owner. Role/context flows to
      // the role context but never grants capabilities. Organisation flows to the
      // institutional context. Workspace flows to the workspace context. Theme is
      // intentionally untouched here.
      setIntent(final.intent);
      setExperienceLevel(final.experience);
      setCurrentRole(roleIdToUserRole(final.role));
      if (final.organisationContext) {
        setInstitutionalContext(
          organisationContextToInstitutionalContext(final.organisationContext),
          null,
        );
      } else {
        setInstitutionalContext(null, null);
      }
      setWorkspaceRequirement(final.workspaceType);

      const completedRecord: FirstInteractionRecord = { ...final, completed: true };
      commit(completedRecord);
      completeOnboarding();

      navigate(destination.route, { state: { destination, record: final } });
    },
    [commit, completeOnboarding, navigate, setCurrentRole, setExperienceLevel, setInstitutionalContext, setIntent, setWorkspaceRequirement],
  );

  const choose = useCallback(
    (patch: Partial<FirstInteractionRecord>, nextStep: Step) => {
      commit({ ...record, ...patch });
      setStep(nextStep);
    },
    [commit, record],
  );

  const back = useCallback(() => {
    const index = stepIndex - 1;
    if (index < 0) return;
    setStep(STEP_ORDER[index]);
  }, [stepIndex]);

  const restart = useCallback(() => {
    const fresh: FirstInteractionRecord = {
      intent: null,
      experience: "guided",
      role: "guest",
      organisationContext: null,
      workspaceType: null,
      completed: false,
    };
    clearFirstInteractionRecord();
    setRecord(fresh);
    setStep("intent");
    setIntent(null);
  }, [setIntent]);

  const pickIntent = useCallback(
    (id: string) => {
      if (id === "explore") {
        complete({ ...record, intent: "explore", role: "guest", organisationContext: null, workspaceType: "personal" });
        return;
      }
      choose({ intent: id as IntentId }, "experience");
    },
    [choose, complete, record],
  );

  const pickExperience = useCallback(
    (level: ExperienceLevel) => choose({ experience: level }, "role"),
    [choose],
  );

  const pickRole = useCallback(
    (role: DiscoveryRoleOrGuest) => {
      if (role === "guest") {
        complete({ ...record, role: "guest", organisationContext: null, workspaceType: "personal" });
        return;
      }
      choose({ role }, "organisation");
    },
    [choose, complete, record],
  );

  const pickOrganisation = useCallback(
    (id: OrganisationContextId) => choose({ organisationContext: id }, "workspace"),
    [choose],
  );

  const pickWorkspace = useCallback(
    (id: WorkspaceTypeId) => complete({ ...record, workspaceType: id }),
    [complete, record],
  );

  const destination = useMemo(() => resolveDestination(record), [record]);

  const progressLabel = `Step ${stepIndex + 1} of ${STEP_ORDER.length}`;

  // Intent, experience, role, organisation and workspace are each a distinct
  // question with its own answer set. Theme is a preference presented inline at
  // the result — it never changes where the user is routed.
  return (
    <main className="afi" data-testid="adaptive-first-interaction">
      <div className="afi-panel">
        <header className="afi-header">
          <MediaImage id="brand-hero-welcome" className="afi-welcome-hero" />
          <div className="afi-brand" aria-label="ZylForge">
            <span className="afi-brand-mark" aria-hidden="true" />
            ZylForge
          </div>
          <p className="afi-progress" role="status" aria-live="polite">
            {progressLabel}
          </p>
          <ol className="afi-stepper" aria-label={progressLabel}>
            {STEP_ORDER.map((s, i) => (
              <li
                key={s}
                className={`afi-step ${i < stepIndex ? "done" : i === stepIndex ? "current" : ""}`}
                aria-current={i === stepIndex ? "step" : undefined}
              >
                {i + 1}
              </li>
            ))}
          </ol>
        </header>

        <section className="afi-body">
          <h1
            className="afi-heading"
            tabIndex={-1}
            ref={headingRef}
          >
            {FIRST_INTERACTION_TITLES[step].heading}
          </h1>
          <p className="afi-subtitle">{FIRST_INTERACTION_TITLES[step].subtitle}</p>

          {step !== "result" && (
            <OptionGrid
              step={step}
              record={record}
              onIntent={pickIntent}
              onExperience={pickExperience}
              onRole={pickRole}
              onOrganisation={pickOrganisation}
              onWorkspace={pickWorkspace}
            />
          )}

          {step === "result" && (
            <div className="afi-result">
              <HeroMedia id="video-hero-loop" className="afi-welcome-loop" />
              <div className="afi-result-icon" aria-hidden="true">
                {resultIcon(destination.resultKind)}
              </div>
              <h2 className="afi-result-headline">{destination.headline}</h2>
              <p className="afi-result-subline">{destination.subline}</p>

              <div className="afi-summary">
                <dl>
                  <SummaryRow label="Intent" value={intentLabel(record.intent)} />
                  <SummaryRow label="Experience" value={EXPERIENCE_OPTIONS.find((o) => o.id === record.experience)?.label ?? record.experience} />
                  <SummaryRow label="Role" value={roleLabel(record.role)} />
                  <SummaryRow label="Context" value={organisationLabel(record.organisationContext)} />
                  <SummaryRow label="Workspace" value={workspaceLabel(record.workspaceType)} />
                </dl>
              </div>

              <div className="afi-theme-choice">
                <label htmlFor="afi-theme-select" className="afi-label">Choose how ZylForge looks</label>
                <span className="afi-theme-note">Appearance is a preference. It is separate from your role and context.</span>
                <div className="afi-theme-control">
                  <span className="afi-theme-swatch" aria-hidden="true" />
                  <select
                    id="afi-theme-select"
                    value={theme}
                    onChange={(event) => setTheme(event.target.value as typeof theme)}
                  >
                    {themes.map((themeId) => (
                      <option key={themeId} value={themeId}>
                        {THEME_METADATA[themeId].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="afi-actions">
                <button type="button" className="afi-button afi-button-primary" onClick={() => complete(record)}>
                  Enter {destination.resultKind === "command-center" ? "Engineering" : "workspace"} →
                </button>
                <button type="button" className="afi-button afi-button-ghost" onClick={restart}>
                  Start over
                </button>
              </div>

              <p className="afi-guest-note">
                {authentication.isAuthenticated
                  ? "Signed in — your choices are saved to your account."
                  : "You are exploring as a guest. Your choices are saved locally on this device."}
              </p>
            </div>
          )}
        </section>

        {step !== "intent" && step !== "result" && (
          <footer className="afi-footer">
            <button type="button" className="afi-button afi-button-ghost" onClick={back}>
              ← Back
            </button>
            <button type="button" className="afi-button afi-button-ghost" onClick={restart}>
              Start over
            </button>
          </footer>
        )}
        {step === "intent" && (
          <footer className="afi-footer">
            <button type="button" className="afi-button afi-button-ghost" onClick={() => complete({ ...record, intent: "explore", role: "guest", organisationContext: null, workspaceType: "personal" })}>
              Just exploring — take me in
            </button>
          </footer>
        )}
      </div>
    </main>
  );
}

function OptionGrid(props: {
  step: Step;
  record: FirstInteractionRecord;
  onIntent: (id: string) => void;
  onExperience: (level: ExperienceLevel) => void;
  onRole: (role: DiscoveryRoleOrGuest) => void;
  onOrganisation: (id: OrganisationContextId) => void;
  onWorkspace: (id: WorkspaceTypeId) => void;
}) {
  const { step, record, onIntent, onExperience, onRole, onOrganisation, onWorkspace } = props;

  let options: DiscoveryOption[] = [];
  let current: string | null = null;
  let handler: ((id: string) => void) | null = null;

  switch (step) {
    case "intent":
      options = INTENT_OPTIONS;
      current = record.intent;
      handler = (id) => onIntent(id);
      break;
    case "experience":
      options = EXPERIENCE_OPTIONS;
      current = record.experience;
      handler = (id) => onExperience(id as ExperienceLevel);
      break;
    case "role":
      options = ROLE_OPTIONS;
      current = record.role;
      handler = (id) => onRole(id as DiscoveryRoleOrGuest);
      break;
    case "organisation":
      options = ORGANISATION_OPTIONS;
      current = record.organisationContext;
      handler = (id) => onOrganisation(id as OrganisationContextId);
      break;
    case "workspace":
      options = WORKSPACE_OPTIONS;
      current = record.workspaceType;
      handler = (id) => onWorkspace(id as WorkspaceTypeId);
      break;
    default:
      return null;
  }

  return (
    <div className="afi-options" role="radiogroup" aria-label={FIRST_INTERACTION_TITLES[step].heading}>
      {options.map((opt) => {
        const selected = current === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`afi-option ${selected ? "selected" : ""}`}
            onClick={() => handler?.(opt.id)}
          >
            <span className="afi-option-icon" aria-hidden="true">{opt.icon}</span>
            <span className="afi-option-text">
              <span className="afi-option-label">{opt.label}</span>
              <span className="afi-option-desc">{opt.description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="afi-summary-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function resultIcon(kind: string): string {
  switch (kind) {
    case "command-center":
      return "🧭";
    case "learning-workspace":
      return "🎓";
    case "teaching-workspace":
      return "🧑‍🏫";
    case "research-workspace":
      return "🔬";
    case "engineering-workspace":
      return "⚙️";
    case "institution":
      return "🏛️";
    default:
      return "🌱";
  }
}

function intentLabel(intent: IntentId | null): string {
  return INTENT_OPTIONS.find((o) => o.id === intent)?.label ?? "Open-ended";
}

function roleLabel(role: DiscoveryRoleOrGuest): string {
  if (role === "guest") return "Guest";
  return ROLE_OPTIONS.find((o) => o.id === role)?.label ?? role;
}

function organisationLabel(context: OrganisationContextId | null): string {
  if (!context) return "Personal";
  return ORGANISATION_OPTIONS.find((o) => o.id === context)?.label ?? context;
}

function workspaceLabel(type: WorkspaceTypeId | null): string {
  if (!type) return "Not selected";
  return WORKSPACE_OPTIONS.find((o) => o.id === type)?.label ?? type;
}

export default AdaptiveFirstInteraction;
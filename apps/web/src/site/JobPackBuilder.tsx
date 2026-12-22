/**
 * Fabrication Job Pack builder.
 *
 * This is the commercial path, so it has to be genuinely useful while staying
 * strictly truthful about what the website does and does not do:
 *
 *   - it prepares a local brief in the browser
 *   - it never uploads a file, because no upload path is commissioned
 *   - it never claims the server received anything
 *   - it offers copy, download and an explicit mail-client action
 *
 * Scope and turnaround are agreed only after a human review. No price or
 * instant checkout is implied anywhere.
 */
import { useMemo, useRef, useState } from "react";
import styles from "./JobPackBuilder.module.css";
import { InlineMotion } from "./InlineMotion";

const JOB_TYPES = [
  "Bracket or mounting plate",
  "Shaft, pin or bushing",
  "Enclosure or panel",
  "Frame or weldment",
  "Fixture or jig",
  "Tooling plate or drill template",
  "Spacer, adapter or insert",
  "Sheet-metal cover or folded housing",
  "Tube, pipe or box-section frame",
  "Machine guard or access panel",
  "Assembly or kit of parts",
  "Repair or replacement part",
  "Other (describe below)",
] as const;

const MATERIALS = [
  "Mild steel",
  "Carbon steel sheet or plate",
  "Structural tube or hollow section",
  "Stainless steel (304 / 316)",
  "Galvanised steel",
  "Aluminium (5052 / 6061 / 6082)",
  "Tool steel",
  "Copper",
  "Brass or bronze",
  "Engineering plastic (POM, PA, PET)",
  "Customer-supplied stock",
  "Material not yet decided",
  "Other (describe below)",
] as const;

const UNITS = [
  "Millimetres (mm)",
  "Centimetres (cm)",
  "Metres (m)",
  "Inches (in)",
] as const;

const FABRICATION_METHODS = [
  "CNC milling",
  "CNC turning",
  "Laser cutting",
  "Waterjet cutting",
  "Plasma cutting",
  "Press-brake bending / forming",
  "TIG or MIG welding",
  "Drilling, tapping or reaming",
  "Deburring, grinding or surface preparation",
  "3D printing for a prototype",
  "Manual workshop fabrication and fit-up",
  "Method not yet decided — advise me",
] as const;

const PROCESS_REQUIREMENTS = [
  "Cutting profile or blanks",
  "Machining critical faces or features",
  "Hole making, tapping or threaded inserts",
  "Bending or forming",
  "Welding or structural fabrication",
  "Assembly or fit-up",
  "Surface finish or coating",
  "Inspection before dispatch",
  "I need advice on the process",
] as const;

const SURFACE_FINISH = [
  "As-machined, no finish specified",
  "Deburred and eased edges",
  "Bead blast or shot blast",
  "Brushed or linished",
  "Powder coat or wet paint",
  "Zinc plating or galvanising",
  "Anodised (aluminium)",
  "Heat treatment or stress relief",
  "Advise me on the right finish",
] as const;

const WELDING = [
  "No welding required",
  "Tack only, for location",
  "Continuous full weld",
  "Intermittent or stitch weld",
  "Weld, then machine the critical faces",
  "A written weld procedure is required",
  "Advise me",
] as const;

const MACHINING = [
  "No machining required",
  "Critical faces and bores only",
  "Full machining from solid stock",
  "Finish machining after welding",
  "Boring, reaming or honing required",
  "Thread cutting or tapping required",
  "Advise me",
] as const;

const DRAWINGS = [
  "Yes — complete dimensioned drawings",
  "Yes — but they need engineering review",
  "A sketch or marked-up photograph only",
  "A physical sample, or the failed part",
  "No drawings — the design is part of the job",
  "Not sure yet",
] as const;

const DELIVERABLES = [
  "Dimensioned drawing set",
  "3D model or neutral file (STEP / DXF)",
  "Bill of materials",
  "Cut list / nesting list",
  "Material and finish schedule",
  "Machining or fabrication notes",
  "Weld symbols and weld sequence",
  "Assembly drawing and parts list",
  "Inspection and documentation plan",
  "Assembly sequence",
] as const;

const INSPECTION = [
  "Dimensional inspection record",
  "Material certificate reference",
  "Surface finish record",
  "First-article report",
  "Critical-dimension check",
  "Weld visual inspection",
  "Thread gauge or fit check",
  "Photographic record of the finished part",
  "No formal inspection required",
] as const;

const SCHEDULE = [
  "No fixed date — advise me",
  "Within one week",
  "Within two weeks",
  "Within a month",
  "A specific date (state below)",
] as const;

export interface JobPackDraft {
  jobType: string;
  material: string;
  units: string;
  quantity: string;
  envelope: string;
  thickness: string;
  tolerance: string;
  method: string;
  processes: string[];
  finish: string;
  welding: string;
  machining: string;
  drawings: string;
  referenceFiles: string;
  location: string;
  schedule: string;
  deliverables: string[];
  inspection: string[];
  notes: string;
  name: string;
  organisation: string;
  email: string;
  phone: string;
}

const EMPTY: JobPackDraft = {
  jobType: "",
  material: "",
  units: "Millimetres (mm)",
  quantity: "",
  envelope: "",
  thickness: "",
  tolerance: "",
  method: "",
  processes: [],
  finish: "",
  welding: "",
  machining: "",
  drawings: "",
  referenceFiles: "",
  location: "",
  schedule: "",
  deliverables: [],
  inspection: [],
  notes: "",
  name: "",
  organisation: "",
  email: "",
  phone: "",
};

const DRAFT_HEADING = "Fabrication Job Pack — prepared brief";

/** Render the draft as plain text so it can be copied, saved or mailed. */
export function draftToText(d: JobPackDraft): string {
  const line = (label: string, value: string) =>
    `${label}: ${value.trim() || "—"}`;
  const list = (values: string[]) => (values.length ? values.join("; ") : "—");
  return [
    DRAFT_HEADING,
    "Prepared locally in the browser. Not submitted to a server.",
    "",
    "-- Part --",
    line("Job type", d.jobType),
    line("Material", d.material),
    line("Units", d.units),
    line("Quantity", d.quantity),
    line("Envelope / max dimension", d.envelope),
    line("Thickness or stock", d.thickness),
    line("Tolerance or fit", d.tolerance),
    line("Preferred method", d.method),
    line("Processes required", list(d.processes)),
    "",
    "-- Finish and process --",
    line("Surface finish", d.finish),
    line("Welding", d.welding),
    line("Machining", d.machining),
    "",
    "-- Drawings and references --",
    line("Drawings available", d.drawings),
    line("Reference files I can provide", d.referenceFiles),
    "",
    "-- Schedule --",
    line("Required", d.schedule),
    "",
    "-- Deliverables --",
    line("Requested", list(d.deliverables)),
    line("Inspection / documentation", list(d.inspection)),
    "",
    "-- Notes --",
    d.notes.trim() || "—",
    "",
    "-- Contact --",
    line("Name", d.name),
    line("Organisation", d.organisation),
    line("Email", d.email),
    line("Phone", d.phone),
    line("Location", d.location),
    "",
    "Reminder: no file was uploaded. Drawings, models and confidential",
    "documents must be sent only through a channel the ZylForge services",
    "owner has approved.",
  ].join("\n");
}

function Fieldset({
  legend,
  hint,
  children,
}: {
  legend: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </fieldset>
  );
}

export function JobPackBuilder() {
  const [draft, setDraft] = useState<JobPackDraft>(EMPTY);
  const [prepared, setPrepared] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const [stale, setStale] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  /**
   * Discard a prepared brief once any field changes.
   *
   * Without this the panel keeps showing a brief assembled from values the
   * visitor has since edited, which reads as a prepared brief for the current
   * answers when it is not. The brief carries units, material and quantity
   * into a commercial enquiry, so a stale one is misleading rather than merely
   * untidy. The earlier builder discarded on every edit; this keeps that.
   */
  function invalidate() {
    if (prepared) {
      setPrepared(null);
      setCopied("idle");
      setStale(true);
    }
  }

  const set = <K extends keyof JobPackDraft>(
    key: K,
    value: JobPackDraft[K],
  ) => {
    invalidate();
    setDraft((d) => ({ ...d, [key]: value }));
  };

  const toggle = (
    key: "processes" | "deliverables" | "inspection",
    value: string,
  ) => {
    invalidate();
    setDraft((d) => ({
      ...d,
      [key]: d[key].includes(value)
        ? d[key].filter((v) => v !== value)
        : [...d[key], value],
    }));
  };

  const completeness = useMemo(() => {
    const required = [
      draft.jobType,
      draft.material,
      draft.quantity,
      draft.name,
      draft.email,
    ];
    return required.filter((v) => v.trim()).length / required.length;
  }, [draft]);

  function validate(): string[] {
    const problems: string[] = [];
    if (!draft.jobType) problems.push("Choose the type of part.");
    if (!draft.material)
      problems.push("Choose a material, or say it is undecided.");
    if (!draft.quantity.trim()) problems.push("State how many parts you need.");
    if (!draft.name.trim()) problems.push("Add a contact name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      problems.push("Add a valid email address.");
    }
    return problems;
  }

  function prepare() {
    const problems = validate();
    setErrors(problems);
    setStale(false);
    if (problems.length) {
      setPrepared(null);
      return;
    }
    setPrepared(draftToText(draft));
    setCopied("idle");
    requestAnimationFrame(() =>
      resultRef.current?.scrollIntoView({ block: "nearest" }),
    );
  }

  async function copyDraft() {
    if (!prepared) return;
    try {
      await navigator.clipboard.writeText(prepared);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  }

  function downloadDraft() {
    if (!prepared) return;
    const blob = new Blob([prepared], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zylforge-job-pack-brief.txt";
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const mailto = prepared
    ? "mailto:quotes@zylforge.com?subject=" +
      encodeURIComponent("Fabrication Job Pack brief") +
      "&body=" +
      encodeURIComponent(prepared)
    : "";

  return (
    <section className={styles.builder} aria-labelledby="jobpack-heading">
      <div className={styles.intro}>
        <p className="eyebrow">Fabrication Job Pack</p>
        <h2 id="jobpack-heading">Build the brief before you send it.</h2>
        <p>
          Answer what you know. The builder assembles a structured brief you can
          review, save and send yourself. It works out what a fabricator needs
          to quote without you having to write it from scratch.
        </p>
        <p className={styles.notice}>
          <strong>This page does not upload files.</strong> No drawing, model or
          confidential document is transmitted from this website. Nothing here
          is submitted to a server — you prepare the brief locally and send it
          through a channel the services owner has approved.
        </p>
        <figure className={styles.journey}>
          <img
            src="/media/generated/job-pack-journey-concept.webp"
            alt="Generated concept scene of a measured steel bracket, fabrication drawings and inspection tools"
            width="1440"
            height="810"
            loading="lazy"
          />
          <figcaption>
            Generated concept illustration — not a customer part, issued Job
            Pack, quotation or inspection result.
          </figcaption>
        </figure>
        <InlineMotion id="job-pack" surface="service" />
      </div>

      {/*
        Every <select> below carries an explicit aria-label.
        A <label> that wraps a <select> absorbs the option text into its own
        text content, so the field's accessible name becomes the whole option
        list — "MaterialChoose a materialMild steelCarbon steel sheet or
        plate…" — and a screen reader announces that instead of the field name.
        The aria-label overrides it, matching the theme selector in Layout.tsx.
        The wrapping label is kept because the field layout depends on it.
      */}
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          prepare();
        }}
      >
        <Fieldset legend="1 · What are you making?">
          <label>
            Job type
            <select
              aria-label="Job type"
              value={draft.jobType}
              onChange={(e) => set("jobType", e.target.value)}
            >
              <option value="">Choose a job type</option>
              {JOB_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Material
            <select
              aria-label="Material"
              value={draft.material}
              onChange={(e) => set("material", e.target.value)}
            >
              <option value="">Choose a material</option>
              {MATERIALS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label>
            Preferred fabrication method
            <select
              aria-label="Preferred fabrication method"
              value={draft.method}
              onChange={(e) => set("method", e.target.value)}
            >
              <option value="">Choose a method</option>
              {FABRICATION_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.processes}>
            <p>Processes that may be needed</p>
            <div
              className={styles.choices}
              role="group"
              aria-label="Fabrication processes"
            >
              {PROCESS_REQUIREMENTS.map((process) => (
                <label key={process} className={styles.choice}>
                  <input
                    type="checkbox"
                    checked={draft.processes.includes(process)}
                    onChange={() => toggle("processes", process)}
                  />
                  {process}
                </label>
              ))}
            </div>
          </div>
        </Fieldset>

        <Fieldset
          legend="2 · Size and quantity"
          hint="Give the largest dimension and the tolerance that actually matters. Approximate values are fine at this stage."
        >
          <label>
            Units
            <select
              aria-label="Units"
              value={draft.units}
              onChange={(e) => set("units", e.target.value)}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={draft.quantity}
              onChange={(e) => set("quantity", e.target.value)}
              placeholder="e.g. 12"
            />
          </label>
          <label>
            Envelope / largest dimension
            <input
              type="text"
              value={draft.envelope}
              onChange={(e) => set("envelope", e.target.value)}
              placeholder="e.g. 240 x 80 x 40"
            />
          </label>
          <label>
            Thickness or stock size
            <input
              type="text"
              value={draft.thickness}
              onChange={(e) => set("thickness", e.target.value)}
              placeholder="e.g. 10 mm plate, or 40 mm bar"
            />
          </label>
          <label>
            Tolerance or fit
            <input
              type="text"
              value={draft.tolerance}
              onChange={(e) => set("tolerance", e.target.value)}
              placeholder="e.g. +/- 0.1 mm on the bore"
            />
          </label>
        </Fieldset>

        <Fieldset
          legend="3 · Finish and process"
          hint="Choose the closest option and describe the rest in the notes. Approximate answers are fine at this stage."
        >
          <label>
            Surface finish
            <select
              aria-label="Surface finish"
              value={draft.finish}
              onChange={(e) => set("finish", e.target.value)}
            >
              <option value="">Choose a finish</option>
              {SURFACE_FINISH.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <label>
            Welding requirements
            <select
              aria-label="Welding requirements"
              value={draft.welding}
              onChange={(e) => set("welding", e.target.value)}
            >
              <option value="">Choose a welding requirement</option>
              {WELDING.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </label>
          <label>
            Machining requirements
            <select
              aria-label="Machining requirements"
              value={draft.machining}
              onChange={(e) => set("machining", e.target.value)}
            >
              <option value="">Choose a machining requirement</option>
              {MACHINING.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </Fieldset>

        <Fieldset
          legend="4 · Drawings and references"
          hint="Nothing is uploaded from this page, because no upload path is commissioned. Say what you have and we will agree a channel during review."
        >
          <label>
            Drawings available?
            <select
              aria-label="Drawings available"
              value={draft.drawings}
              onChange={(e) => set("drawings", e.target.value)}
            >
              <option value="">Choose an option</option>
              {DRAWINGS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.wide}>
            Reference files you can provide
            <input
              type="text"
              value={draft.referenceFiles}
              onChange={(e) => set("referenceFiles", e.target.value)}
              placeholder="e.g. STEP model, 2D PDF, photographs of the failed part, a hand sketch"
            />
          </label>
        </Fieldset>

        <Fieldset
          legend="5 · What should the pack contain?"
          hint="Select everything you want the pack to cover."
        >
          <div
            className={styles.choices}
            role="group"
            aria-label="Deliverables"
          >
            {DELIVERABLES.map((d) => (
              <label key={d} className={styles.choice}>
                <input
                  type="checkbox"
                  checked={draft.deliverables.includes(d)}
                  onChange={() => toggle("deliverables", d)}
                />
                {d}
              </label>
            ))}
          </div>
        </Fieldset>

        <Fieldset legend="6 · Inspection and documentation">
          <div className={styles.choices} role="group" aria-label="Inspection">
            {INSPECTION.map((d) => (
              <label key={d} className={styles.choice}>
                <input
                  type="checkbox"
                  checked={draft.inspection.includes(d)}
                  onChange={() => toggle("inspection", d)}
                />
                {d}
              </label>
            ))}
          </div>
        </Fieldset>

        <Fieldset legend="7 · Schedule">
          <label>
            When do you need it?
            <select
              aria-label="When do you need it?"
              value={draft.schedule}
              onChange={(e) => set("schedule", e.target.value)}
            >
              <option value="">Choose a schedule</option>
              {SCHEDULE.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </Fieldset>

        <Fieldset
          legend="8 · Anything else"
          hint="Describe the application, constraints, finish or environment. Do not paste confidential content here."
        >
          <label className={styles.wide}>
            Notes
            <textarea
              aria-label="Notes"
              rows={4}
              value={draft.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="What the part does, what it must fit, and what would make it fail."
            />
          </label>
        </Fieldset>

        <Fieldset legend="9 · Contact">
          <label>
            Name
            <input
              type="text"
              autoComplete="name"
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </label>
          <label>
            Organisation
            <input
              type="text"
              autoComplete="organization"
              value={draft.organisation}
              onChange={(e) => set("organisation", e.target.value)}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </label>
          <label>
            Phone (optional)
            <input
              type="tel"
              autoComplete="tel"
              value={draft.phone}
              onChange={(e) => set("phone", e.target.value)}
            />
          </label>
          <label>
            Location
            <input
              type="text"
              autoComplete="country-name"
              value={draft.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="City and country, so we can judge delivery and time zone"
            />
          </label>
        </Fieldset>

        {errors.length > 0 && (
          <div className={styles.errors} role="alert">
            <p>Before the brief can be prepared:</p>
            <ul>
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.actions}>
          <button type="submit" className="button">
            Prepare local brief
          </button>
          <p className={styles.progress} aria-live="polite">
            {Math.round(completeness * 100)}% of the essential fields completed.
          </p>
        </div>
      </form>

      <div className={styles.result} ref={resultRef}>
        {prepared ? (
          <>
            <h3 id="prepared-brief-heading">Your prepared brief</h3>
            <p className={styles.resultNote}>
              This text exists only in this browser tab. It has not been sent
              anywhere. Copy it, save it, or open it in your mail client and
              send it yourself.
            </p>
            <pre
              className={styles.draft}
              id="prepared-draft"
              aria-labelledby="prepared-brief-heading"
              tabIndex={0}
            >
              {prepared}
            </pre>
            <div className={styles.resultActions}>
              <button type="button" className="button" onClick={copyDraft}>
                Copy brief
              </button>
              <button
                type="button"
                className="button secondary"
                onClick={downloadDraft}
              >
                Download as .txt
              </button>
              <a className="button secondary" href={mailto}>
                Open in mail client
              </a>
            </div>
            <p className={styles.copyState} aria-live="polite">
              {copied === "ok"
                ? "Copied to the clipboard."
                : copied === "fail"
                  ? "The clipboard is unavailable. Select the text and copy it manually."
                  : ""}
            </p>
            <p className={styles.boundary}>
              Scope, lead time and price are reviewed and agreed per job. This
              page does not quote, take payment or submit a request for you.
            </p>
          </>
        ) : (
          <p
            className={stale ? styles.stale : styles.resultEmpty}
            role="status"
          >
            {stale ? (
              <>
                Details changed. The previous brief was discarded — press{" "}
                <strong>Prepare local brief</strong> to rebuild it from your
                current answers.
              </>
            ) : (
              <>
                Complete the fields and press{" "}
                <strong>Prepare local brief</strong>. Your answers stay in this
                tab until you choose to send them.
              </>
            )}
          </p>
        )}
      </div>
    </section>
  );
}

import { useEffect, useRef, useState, type FormEvent } from "react";
import { deliverEnquiry, type DeliveryState } from "./enquiry";
export function Intake({
  kind,
  endpoint = null,
}: {
  kind: "quote" | "jobpack" | "contact" | "access";
  endpoint?: string | null;
}) {
  const [draft, setDraft] = useState("");
  const [interactive, setInteractive] = useState(false);
  useEffect(() => {
    setInteractive(true);
  }, []);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [delivery, setDelivery] = useState<DeliveryState>("idle");
  const output = useRef<HTMLTextAreaElement>(null);
  async function prepare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (delivery === "submitting") return;
    const data = new FormData(e.currentTarget);
    if (
      !String(data.get("Name") || "").trim() ||
      String(data.get("Brief") || "").trim().length < 20
    ) {
      setDelivery("validation-error");
      setStatus(
        "Enter a name and a brief of at least 20 non-padding characters. Your details are preserved.",
      );
      return;
    }
    if (endpoint) {
      const message = [...data.entries()]
        .filter(
          ([key, value]) =>
            !["Name", "Email", "Organisation"].includes(key) &&
            String(value).trim(),
        )
        .map(([key, value]) => `${key}: ${String(value).trim()}`)
        .join("\n\n");
      setDelivery("submitting");
      setStatus("Submitting your request…");
      try {
        const result = await deliverEnquiry(endpoint, {
          name: String(data.get("Name") || "").trim(),
          email: String(data.get("Email") || "").trim(),
          company: String(data.get("Organisation") || "").trim(),
          inquiry_type: String(data.get("Enquiry") || ""),
          message,
        });
        setDelivery(result.state);
        setStatus(result.message);
      } catch {
        setDelivery("server-failure");
        setStatus(
          "The delivery configuration is unavailable. Your details are preserved.",
        );
      }
      return;
    }
    const entries = [...data.entries()].filter(([, v]) => String(v).trim());
    setDraft(entries.map(([k, v]) => `${k}: ${String(v).trim()}`).join("\n\n"));
    setStatus(
      "Draft prepared. Nothing has been sent. Copy or save it for your records.",
    );
  }
  async function copy() {
    setBusy(true);
    try {
      await navigator.clipboard.writeText(draft);
      setStatus("Draft copied. Nothing has been sent.");
    } catch {
      output.current?.focus();
      output.current?.select();
      setStatus(
        "Clipboard access is unavailable. The draft is selected; copy it manually.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="intake" aria-labelledby="intake-title">
      <div>
        <p className="eyebrow">Your brief</p>
        <h2 id="intake-title">Make the next step concrete.</h2>
        <p>
          Required fields are marked *. Do not include confidential information.
          {endpoint
            ? "Submission is subject to the reviewed service contract."
            : "No files, payments or server submissions are accepted."}
        </p>
        <noscript>
          <p>
            Draft preparation requires JavaScript. You can still read every
            page; enable JavaScript to prepare a local draft.
          </p>
        </noscript>
      </div>
      <form
        onSubmit={prepare}
        aria-busy={delivery === "submitting"}
        onInvalid={() => {
          setDelivery("validation-error");
          setStatus(
            "Please complete the required fields and enter a valid email address. Your details are preserved.",
          );
        }}
        onChange={() => {
          if (draft) {
            setDraft("");
            setStatus("Details changed. Prepare a new draft.");
          }
        }}
      >
        <fieldset
          className="form-fields"
          disabled={!interactive || delivery === "submitting"}
        >
          <legend className="visually-hidden">Enquiry details</legend>
          <label>
            Name *
            <input name="Name" autoComplete="name" required maxLength={120} />
          </label>
          <label>
            Email *
            <input
              name="Email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label>
            Organisation
            <input
              name="Organisation"
              autoComplete="organization"
              maxLength={160}
            />
          </label>
          <label>
            Enquiry type
            <select
              aria-label="Enquiry type"
              name="Enquiry"
              defaultValue={
                kind === "quote" || kind === "jobpack"
                  ? "Fabrication job pack"
                  : kind === "access"
                    ? "Controlled product access"
                    : "General enquiry"
              }
            >
              {[
                "General enquiry",
                "Fabrication job pack",
                "BOM and cut list",
                "Controlled product access",
                "Institution or learning",
                "Partnership",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {(kind === "quote" || kind === "jobpack") && (
            <label>
              Preferred quotation currency
              <select aria-label="Preferred quotation currency" name="Currency">
                <option>NGN</option>
                <option>USD</option>
                <option>GBP</option>
                <option>EUR</option>
              </select>
            </label>
          )}
          {kind === "jobpack" && (
            <>
              <label>
                Drawing or dimension source
                <select
                  aria-label="Drawing or dimension source"
                  name="Source drawings"
                  defaultValue="To be confirmed"
                >
                  <option>To be confirmed</option>
                  <option>Dimensioned drawing available</option>
                  <option>Sketch or measurements available</option>
                  <option>Existing part or sample</option>
                </select>
              </label>
              <label>
                Unit system
                <select
                  aria-label="Unit system"
                  name="Units"
                  defaultValue="Millimetres"
                >
                  <option>Millimetres</option>
                  <option>Inches</option>
                  <option>Not yet decided</option>
                </select>
              </label>
              <label>
                Material or grade
                <input
                  name="Material"
                  maxLength={160}
                  placeholder="Known grade, or write to be confirmed"
                />
              </label>
              <label>
                Quantity
                <input
                  name="Quantity"
                  maxLength={80}
                  placeholder="Estimated count, or write to be confirmed"
                />
              </label>
              <label>
                Target date, if known
                <input name="Target date" type="date" />
              </label>
              <fieldset className="wide jobpack-deliverables">
                <legend>Documents to discuss</legend>
                <label>
                  <input
                    type="checkbox"
                    name="Requested document"
                    value="Requirements and assumptions"
                  />{" "}
                  Requirements and assumptions
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="Requested document"
                    value="Bill of materials"
                  />{" "}
                  Bill of materials
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="Requested document"
                    value="Cut list"
                  />{" "}
                  Cut list
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="Requested document"
                    value="Fabrication sequence"
                  />{" "}
                  Fabrication sequence
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="Requested document"
                    value="Inspection notes"
                  />{" "}
                  Inspection notes
                </label>
              </fieldset>
            </>
          )}
          <label className="wide">
            Brief *
            <textarea
              name="Brief"
              rows={6}
              required
              minLength={20}
              maxLength={5000}
              placeholder="Outcome, available inputs, constraints and timing…"
            />
          </label>
          <label className="check wide">
            <input type="checkbox" required />
            {endpoint
              ? "I agree to send these details for the stated enquiry. *"
              : "I understand this prepares a local draft and sends nothing. *"}
          </label>
          <button
            type="submit"
            className="button"
            disabled={delivery === "submitting"}
          >
            {delivery === "submitting"
              ? "Submitting…"
              : endpoint
                ? "Send enquiry"
                : "Prepare draft"}{" "}
            <span aria-hidden="true">↗</span>
          </button>
          <p className="form-status wide" role="status">
            {status}
          </p>
          {draft && (
            <div className="wide draft">
              <label>
                Prepared draft
                <textarea
                  aria-label="Prepared draft"
                  ref={output}
                  value={draft}
                  readOnly
                  rows={10}
                />
              </label>
              <div className="actions">
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy}
                  onClick={copy}
                >
                  {busy ? "Copying…" : "Copy draft"}
                </button>
                <a
                  className="text-link"
                  href={
                    "mailto:" +
                    (kind === "quote" || kind === "jobpack"
                      ? "quotes@zylforge.com"
                      : "hello@zylforge.com") +
                    "?subject=" +
                    encodeURIComponent(
                      "ZylForge " +
                        (kind === "quote" || kind === "jobpack"
                          ? "scope request"
                          : "enquiry"),
                    ) +
                    "&body=" +
                    encodeURIComponent(draft)
                  }
                >
                  Open email draft ↗
                </a>
                <a
                  className="text-link"
                  download="zylforge-enquiry.txt"
                  href={
                    "data:text/plain;charset=utf-8," + encodeURIComponent(draft)
                  }
                >
                  Save text draft ↓
                </a>
              </div>
              <p className="caption">
                Opening an email draft requires your mail application. Review
                and send it yourself; mailbox delivery has not been verified
                here.
              </p>
            </div>
          )}
        </fieldset>
      </form>
    </section>
  );
}

// GuidedTour — coach-mark tour over the REAL workbench (help parity step 3).
//
// Zero dependencies: a fixed overlay dims the page except a cut-out around
// the current step's anchor element; the card explains the step with
// next/prev/skip. Steps address real surfaces by CSS selector; a missing
// anchor (collapsed <details>, different route) is SKIPPED with its label
// named in the card footer — the tour never blocks on UI it cannot see, and
// never pretends a step happened.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./GuidedTour.css";

export interface TourStep {
  /** CSS selector of the element this step spotlights. */
  selector: string;
  title: string;
  body: string;
}

export const WORKBENCH_TOUR_STORAGE_KEY = "zylforge:tour-workbench-done";

export const WORKBENCH_TOUR_STEPS: TourStep[] = [
  {
    selector: "[data-testid='extrude-depth-handle'], .engineering-viewport canvas",
    title: "The 3D viewport",
    body: "Your model renders here from real kernel-measured geometry. Drag to orbit, scroll to zoom — and when a part has an extrusion, a depth handle rides its top so you can drag the thickness directly.",
  },
  {
    selector: ".metrics",
    title: "Measured properties",
    body: "Volume, surface area, size and topology — measured by the kernel, never estimated. These numbers follow whatever model is loaded.",
  },
  {
    selector: "[data-testid='qp-drilled-plate'], .qp-section",
    title: "Quick Parts",
    body: "One click builds a complete parametric part — features recorded, real OCCT geometry. Use the parameter editor to change plate width, bore radius or tube length before building.",
  },
  {
    selector: "[data-testid='op-extrude_profile'], .modelling-panel",
    title: "Modelling operations",
    body: "Every operation goes through the gate: Plan (the kernel binds parameters) → read its summary → Approve → execute. Sketch on a face, split bodies, pattern along paths — all here.",
  },
  {
    selector: ".proof-panel",
    title: "Proof of Geometry",
    body: "ZylForge's signature capability: the kernel's measurements as Ed25519-signed records anyone can verify offline. Try 'Prove this model', then the tamper demo.",
  },
];

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export default function GuidedTour({
  steps,
  storageKey,
  onFinished,
}: {
  steps: TourStep[];
  storageKey: string;
  onFinished?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [anchorFound, setAnchorFound] = useState(true);
  const cardRef = useRef<HTMLDivElement>(null);

  // Resolve the current step's anchor; missing anchors skip forward (and a
  // tour of only-missing anchors ends honestly).
  useLayoutEffect(() => {
    let current = index;
    let found: HTMLElement | null = null;
    while (current < steps.length) {
      found = document.querySelector<HTMLElement>(steps[current].selector);
      if (found) break;
      current += 1;
    }
    if (current !== index) {
      if (current >= steps.length) {
        finish(true);
        return;
      }
      setIndex(current);
      return;
    }
    setAnchorFound(Boolean(found));
    if (!found) return;
    const update = () => {
      const box = found!.getBoundingClientRect();
      setRect({ top: box.top, left: box.left, width: box.width, height: box.height });
    };
    update();
    // Follow scroll/resize so the spotlight never detaches from its step.
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, steps]);

  function finish(completed: boolean) {
    try {
      window.localStorage.setItem(storageKey, completed ? "done" : "dismissed");
    } catch {
      // Private mode: completion simply won't persist — the tour still works.
    }
    onFinished?.();
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") finish(false);
      if (event.key === "ArrowRight") setIndex((i) => Math.min(i + 1, steps.length - 1));
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length]);

  if (index >= steps.length) return null;
  const step = steps[index];
  const pad = 8;

  return (
    <div className="guided-tour" role="dialog" aria-label="Guided tour" data-testid="guided-tour">
      <div
        className="guided-tour-spotlight"
        style={
          rect
            ? {
                clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${
                  rect.left - pad
                }px 0, ${rect.left - pad}px 100%, ${rect.left + rect.width + pad}px 100%, ${
                  rect.left + rect.width + pad
                }px 0, 0 0)`,
              }
            : undefined
        }
        onClick={() => finish(false)}
      />
      <div
        ref={cardRef}
        className="guided-tour-card"
        style={
          rect
            ? {
                top: Math.min(rect.top + rect.height + pad + 4, window.innerHeight - 190),
                left: Math.max(12, Math.min(rect.left, window.innerWidth - 340)),
              }
            : { top: "40%", left: "50%", transform: "translateX(-50%)" }
        }
        data-testid="guided-tour-card"
      >
        <div className="guided-tour-progress" aria-hidden="true">
          {index + 1} / {steps.length}
        </div>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        {!anchorFound && (
          <p className="guided-tour-missing" data-testid="guided-tour-missing">
            This section is collapsed right now — expand it to follow along, or continue.
          </p>
        )}
        <div className="guided-tour-actions">
          <button type="button" className="ghost" onClick={() => finish(false)} data-testid="tour-skip">
            Skip tour
          </button>
          <div className="guided-tour-nav">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              data-testid="tour-prev"
            >
              Back
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                if (index === steps.length - 1) {
                  finish(true);
                } else {
                  setIndex((i) => i + 1);
                }
              }}
              data-testid="tour-next"
            >
              {index === steps.length - 1 ? "Finish" : "Next"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

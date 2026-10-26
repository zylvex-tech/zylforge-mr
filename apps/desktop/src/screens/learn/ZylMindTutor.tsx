// ZylMindTutor — the Learn home's tutor, wired to the REAL AI chat pipeline
// (EDU-003 / F4): the question goes through the same chatStore sendMessage
// the AI Engineer uses, prefixed with the tutor's evidence-boundary charter.
//
// The boundary (stated to the learner, not just enforced): ZylMind EXPLAINS
// and SUGGESTS; it never claims to have measured geometry. Facts about
// models come from the kernel — when a question needs a measurement, the
// tutor points at the workbench tool that produces it.

import { useEffect, useRef, useState } from "react";
import { useChatStore } from "../../domain/ai/chatStore";
import "./ZylMindTutor.css";

const TUTOR_CHARTER = [
  "You are ZylMind, the tutor inside ZylForge's Learn workspace.",
  "Teach mechanical design fundamentals: sketching, constraints, extrusion,",
  "booleans, assemblies, materials, tolerances. Prefer short, concrete",
  "explanations with worked numbers. When a question needs a real measurement",
  "or geometry operation, say the kernel is the source of truth and name the",
  "workbench tool that produces it - never invent a measured value.",
].join(" ");

export default function ZylMindTutor() {
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messages = useChatStore((s) => s.messages);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const streaming = useChatStore((s) => s.streaming);
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Keep only the tutor-visible tail in view as replies stream in.
  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [messages.length, streaming]);

  async function ask(): Promise<void> {
    const text = question.trim();
    if (!text || pending || streaming) return;
    setPending(true);
    setError(null);
    try {
      await sendMessage(`${TUTOR_CHARTER}\n\nStudent question: ${text}`);
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setPending(false);
    }
  }

  const tutorMessages = messages.slice(-6);

  return (
    <div className="zylmind-tutor">
      {tutorMessages.length > 0 && (
        <div className="zylmind-transcript" ref={transcriptRef} data-testid="zylmind-transcript">
          {tutorMessages.map((message) => (
            <div key={message.id} className={`zylmind-bubble ${message.role}`}>
              <span className="zylmind-role">{message.role === "user" ? "You" : "ZylMind"}</span>
              <span>{message.content}</span>
            </div>
          ))}
          {streaming && <div className="zylmind-typing">ZylMind is answering…</div>}
        </div>
      )}
      <div className="zylmind-input-row">
        <input
          type="text"
          data-testid="zylmind-input"
          placeholder="Ask about sketches, constraints, extrusion, tolerances…"
          value={question}
          aria-label="Ask ZylMind"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void ask();
          }}
        />
        <button
          type="button"
          data-testid="zylmind-ask"
          onClick={() => void ask()}
          disabled={pending || streaming || question.trim().length === 0}
        >
          {pending || streaming ? "…" : "Ask"}
        </button>
      </div>
      {error && (
        <p className="zylmind-error" role="alert" data-testid="zylmind-error">{error}</p>
      )}
      <p className="governance-note">
        ZylMind explains and suggests — the kernel measures. When an answer needs a real
        measurement, ZylMind names the workbench tool that produces it.
      </p>
    </div>
  );
}

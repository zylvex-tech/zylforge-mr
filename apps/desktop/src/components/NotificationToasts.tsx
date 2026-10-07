import { useEffect, useRef, useState } from "react";
import { useNotifications } from "../domain/notifications";

/**
 * On-screen toasts for engineering events — the VISIBLE half of
 * pushNotification.
 *
 * OWNER-GATE FAILURE (2026-10-07): error notifications (e.g. the Save As
 * refusal) only incremented the bell badge and populated a popover the user
 * has to open — on screen, a refusal was effectively SILENT, and a save that
 * produced no file looked like a save that did nothing. The error-honesty
 * contract is: every pushNotification surfaces ON SCREEN as a transient
 * toast (fixed, bottom-right) in addition to the bell. Errors stay until
 * dismissed; everything else auto-dismisses.
 *
 * Mounted once in the application shell, above routed content, below modal
 * surfaces (menus 1000 < toasts 1500 < workspace switcher 2000 < palette).
 */

type Toast = { id: string; kind: string; title: string; detail?: string };

const AUTO_DISMISS_MS = 8000;

export function NotificationToasts() {
  const notifications = useNotifications((state) => state.notifications);
  const markRead = useNotifications((state) => state.markRead);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seen = useRef<Set<string>>(new Set());
  // The persisted store replays history on mount; only notifications that
  // ARRIVE while mounted become toasts.
  const primed = useRef(false);

  useEffect(() => {
    // First run after mount: mark whatever the persisted store replayed as
    // seen WITHOUT toasting history — regardless of whether it is empty.
    if (!primed.current) {
      for (const n of notifications) seen.current.add(n.id);
      primed.current = true;
      return;
    }
    const fresh = notifications.filter((n) => !seen.current.has(n.id));
    if (fresh.length === 0) return;
    for (const n of fresh) seen.current.add(n.id);
    setToasts((prev) => {
      const next = [...fresh.map((n) => ({ id: n.id, kind: n.kind, title: n.title, detail: n.detail })), ...prev];
      return next.slice(0, 3);
    });
    for (const n of fresh) {
      if (n.kind !== "error") {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== n.id));
        }, AUTO_DISMISS_MS);
      }
    }
  }, [notifications]);

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    markRead(id);
  };

  if (toasts.length === 0) return null;

  return (
    <div
      data-testid="notification-toasts"
      style={{
        position: "fixed",
        right: 16,
        bottom: 40,
        zIndex: 1500,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxWidth: 420,
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="alert"
          data-testid="notification-toast"
          data-kind={t.kind}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            padding: "10px 12px",
            background: "var(--zf-surface-panel, #101a26)",
            border: `1px solid ${t.kind === "error" ? "#ff6b6b" : "#00d4c8"}`,
            borderLeftWidth: 4,
            borderRadius: 6,
            boxShadow: "0 6px 24px rgba(0,0,0,0.45)",
            color: "#dbe7f0",
            fontFamily: "monospace",
            fontSize: 12,
          }}
        >
          <span aria-hidden="true" style={{ color: t.kind === "error" ? "#ff6b6b" : "#00d4c8", fontWeight: 700 }}>
            {t.kind === "error" ? "✕" : "ℹ"}
          </span>
          <span style={{ flex: 1 }}>
            <strong style={{ display: "block", marginBottom: 2 }}>{t.title}</strong>
            {t.detail && <span style={{ color: "#aabccb" }}>{t.detail}</span>}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            data-testid="toast-dismiss"
            onClick={() => dismiss(t.id)}
            style={{
              background: "transparent",
              border: "none",
              color: "#8899aa",
              cursor: "pointer",
              fontSize: 14,
              lineHeight: 1,
              padding: 0,
            }}
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export default NotificationToasts;

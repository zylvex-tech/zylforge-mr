import { useEffect, useRef } from "react";
import { useNotifications, unreadNotificationCount, type AppNotification } from "../domain/notifications";

// Notifications popover — a real dropdown fed by the local notifications store.
// It is hidden until the bell is clicked (or `ui:toggle-notifications` is
// dispatched), renders a live list of recent local engineering events, and
// supports mark-read / mark-all-read / clear. There is no permanently visible
// drawer: the old styles.css `.notifications-drawer` made it always visible,
// which industrial.css overrides.

const KIND_ICON: Record<AppNotification["kind"], string> = {
  "step-loaded": "▣",
  "step-saved": "✎",
  "step-exported": "⇪",
  "project-saved": "✎",
  "approval-required": "⚠",
  error: "✕",
  info: "ℹ",
};

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  if (sameDay) {
    return date.toLocaleTimeString("en-GB", { hour12: false, hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function Notifications() {
  const notifications = useNotifications((state) => state.notifications);
  const open = useNotifications((state) => state.open);
  const setOpen = useNotifications((state) => state.setOpen);
  const markRead = useNotifications((state) => state.markRead);
  const markAllRead = useNotifications((state) => state.markAllRead);
  const clear = useNotifications((state) => state.clear);
  const rootRef = useRef<HTMLDivElement>(null);

  const unread = unreadNotificationCount(notifications);

  // Close on outside click / Escape, like the app menus.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);

  return (
    <div className="notifications" ref={rootRef}>
      <button
        type="button"
        className="notifications-button"
        aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="notifications-icon" aria-hidden="true">🔔</span>
        {unread > 0 && <span className="notifications-badge" aria-hidden="true">{unread > 99 ? "99+" : unread}</span>}
      </button>

      {open && (
        <div className="notifications-popover" role="dialog" aria-label="Notifications">
          <div className="notifications-header">
            <h3>Notifications</h3>
            <div className="notifications-header-actions">
              {unread > 0 && (
                <button type="button" className="notifications-action" onClick={markAllRead}>
                  Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button type="button" className="notifications-action" onClick={clear}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="notifications-list">
            {notifications.length === 0 ? (
              <div className="notification-empty">
                <strong>No notifications</strong>
                <span>Kernel events (STEP loads, saves, exports, approvals) will appear here.</span>
              </div>
            ) : (
              notifications.map((notification) => (
                <button
                  type="button"
                  key={notification.id}
                  className={`notification-item${notification.read ? " read" : ""}`}
                  onClick={() => markRead(notification.id)}
                >
                  <span className={`notification-kind kind-${notification.kind}`} aria-hidden="true">
                    {KIND_ICON[notification.kind]}
                  </span>
                  <span className="notification-body">
                    <span className="notification-title">{notification.title}</span>
                    {notification.detail && <span className="notification-detail">{notification.detail}</span>}
                    <span className="notification-time">{formatTime(notification.timestamp)}</span>
                  </span>
                  {!notification.read && <span className="notification-dot" aria-label="Unread" />}
                </button>
              ))
            )}
          </div>

          <div className="notifications-footer">
            {notifications.length > 0
              ? `${unread} unread · ${notifications.length} total · local events only`
              : "Local events only — nothing is fetched from a server"}
          </div>
        </div>
      )}
    </div>
  );
}

export default Notifications;

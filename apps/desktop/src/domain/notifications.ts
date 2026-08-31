// Local notifications store — the single source of truth for the shell's
// notification popover. Events are pushed by real local activity (STEP load,
// project save, STEP export, approval-required from the geometry gate) and by
// the shell when command dispatch happens. Nothing here is server-sent; the
// store is deliberately local-first and persists across launches.
import { create } from "zustand";

export type NotificationKind =
  | "step-loaded"
  | "step-saved"
  | "step-exported"
  | "project-saved"
  | "approval-required"
  | "error"
  | "info";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  detail?: string;
  timestamp: number;
  read: boolean;
};

type NotificationsState = {
  notifications: AppNotification[];
  /** Whether the shell popover is open (driven here so the `ui:toggle-notifications`
   *  command and the bell button share one state). */
  open: boolean;
  push: (kind: NotificationKind, title: string, detail?: string) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
};

export const MAX_NOTIFICATIONS = 200;
export const NOTIFICATIONS_STORAGE_KEY = "zylforge-notifications";
const DEFAULT_OPEN = false;

function newNotificationId(): string {
  return `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadPersisted(): AppNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is AppNotification => {
        if (!item || typeof item !== "object") return false;
        const n = item as Partial<AppNotification>;
        return typeof n.id === "string" && typeof n.title === "string" && typeof n.timestamp === "number" && typeof n.read === "boolean";
      })
      .slice(0, MAX_NOTIFICATIONS);
  } catch {
    return [];
  }
}

export const useNotifications = create<NotificationsState>((set) => ({
  notifications: loadPersisted(),
  open: DEFAULT_OPEN,

  push: (kind, title, detail) => {
    const entry: AppNotification = {
      id: newNotificationId(),
      kind,
      title,
      detail,
      timestamp: Date.now(),
      read: false,
    };
    set((state) => {
      const notifications = [entry, ...state.notifications].slice(0, MAX_NOTIFICATIONS);
      try {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
      } catch {
        // Storage can be unavailable (private mode); the in-memory list still works.
      }
      return { notifications };
    });
  },

  markRead: (id) => {
    set((state) => {
      const notifications = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      try {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
      } catch {
        // ignore storage failures — in-memory state is authoritative for the session
      }
      return { notifications };
    });
  },

  markAllRead: () => {
    set((state) => {
      const notifications = state.notifications.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
      } catch {
        // ignore
      }
      return { notifications };
    });
  },

  clear: () => {
    try {
      localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ notifications: [] });
  },

  setOpen: (open) => set({ open }),
  toggleOpen: () => set((state) => ({ open: !state.open })),
}));

/** Imperative push helper usable from event handlers and invoke results. */
export function pushNotification(kind: NotificationKind, title: string, detail?: string): void {
  useNotifications.getState().push(kind, title, detail);
}

export function unreadNotificationCount(notifications: AppNotification[]): number {
  return notifications.filter((n) => !n.read).length;
}

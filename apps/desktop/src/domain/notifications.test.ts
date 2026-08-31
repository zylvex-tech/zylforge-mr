import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_NOTIFICATIONS, NOTIFICATIONS_STORAGE_KEY, pushNotification, unreadNotificationCount, useNotifications } from "./notifications";

function resetStore(): void {
  localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
  useNotifications.setState({ notifications: [], open: false });
}

describe("notifications store", () => {
  beforeEach(resetStore);
  afterEach(resetStore);

  it("pushes unread notifications and counts them", () => {
    pushNotification("step-loaded", "Loaded bracket.step", "V=100000 mm³");
    pushNotification("approval-required", "Plan awaiting approval");
    const { notifications } = useNotifications.getState();
    expect(notifications).toHaveLength(2);
    expect(notifications[0].title).toBe("Plan awaiting approval");
    expect(notifications[0].read).toBe(false);
    expect(unreadNotificationCount(notifications)).toBe(2);
  });

  it("marks individual and all notifications as read", () => {
    pushNotification("step-loaded", "A");
    pushNotification("step-saved", "B");
    const [first] = useNotifications.getState().notifications;
    useNotifications.getState().markRead(first.id);
    expect(unreadNotificationCount(useNotifications.getState().notifications)).toBe(1);
    useNotifications.getState().markAllRead();
    expect(unreadNotificationCount(useNotifications.getState().notifications)).toBe(0);
  });

  it("clears the list and the persisted copy", () => {
    pushNotification("info", "A");
    pushNotification("info", "B");
    useNotifications.getState().clear();
    expect(useNotifications.getState().notifications).toHaveLength(0);
    expect(localStorage.getItem(NOTIFICATIONS_STORAGE_KEY)).toBeNull();
  });

  it("bounds the list to MAX_NOTIFICATIONS", () => {
    for (let i = 0; i < MAX_NOTIFICATIONS + 50; i += 1) {
      pushNotification("info", `event ${i}`);
    }
    expect(useNotifications.getState().notifications.length).toBeLessThanOrEqual(MAX_NOTIFICATIONS);
  });

  it("toggles the popover open state", () => {
    expect(useNotifications.getState().open).toBe(false);
    useNotifications.getState().toggleOpen();
    expect(useNotifications.getState().open).toBe(true);
    useNotifications.getState().toggleOpen();
    expect(useNotifications.getState().open).toBe(false);
  });
});

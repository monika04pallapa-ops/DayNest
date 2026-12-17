import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";
import { apiRequest } from "../lib/api";
import { getLocalDateStr } from "../lib/dateUtils";
import type { Reminder } from "../types";

type PermState = NotificationPermission | "unsupported";

interface NotificationContextValue {
  permission: PermState;
  supported: boolean;
  requestPermission: () => Promise<PermState>;
}

const NotificationContext = createContext<NotificationContextValue>({
  permission: "default",
  supported: false,
  requestPermission: async () => "unsupported",
});

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();

  const userId = user?.id;

  const supported = typeof window !== "undefined" && "Notification" in window;

  const [permission, setPermission] = useState<PermState>(
    supported ? Notification.permission : "unsupported",
  );

  const requestPermission = useCallback(async (): Promise<PermState> => {
    if (!supported) {
      setPermission("unsupported");
      return "unsupported";
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, [supported]);

  // Refresh permission when returning to DayNest
  useEffect(() => {
    const refreshPermission = () => {
      setPermission(supported ? Notification.permission : "unsupported");
    };

    window.addEventListener("focus", refreshPermission);

    document.addEventListener("visibilitychange", refreshPermission);

    return () => {
      window.removeEventListener("focus", refreshPermission);

      document.removeEventListener("visibilitychange", refreshPermission);
    };
  }, [supported]);

  // Check due reminders
  useEffect(() => {
    if (!userId || !preferences.notifications_enabled) {
      return;
    }

    let cancelled = false;
    let checking = false;

    const checkDueReminders = async () => {
      if (cancelled || checking) return;

      checking = true;

      try {
        const data = await apiRequest<{
          reminders: Reminder[];
        }>("/api/reminders");

        if (cancelled) return;

        const now = new Date();
        const todayStr = getLocalDateStr(now);

        const currentHHMM =
          `${String(now.getHours()).padStart(2, "0")}:` +
          `${String(now.getMinutes()).padStart(2, "0")}`;

        const todayDow = now.getDay();

        for (const r of data.reminders) {
          if (cancelled) break;

          if (r.is_completed) continue;

          const snoozeTime = r.snoozed_until
            ? new Date(r.snoozed_until).getTime()
            : null;

          if (snoozeTime !== null && snoozeTime > now.getTime()) {
            continue;
          }

          let isDue = false;

          if (snoozeTime !== null && snoozeTime <= now.getTime()) {
            isDue = true;
          } else if (r.recurrence === "once") {
            isDue =
              r.remind_date < todayStr ||
              (r.remind_date === todayStr && r.remind_time <= currentHHMM);
          } else if (r.recurrence === "daily") {
            isDue = r.remind_date <= todayStr && r.remind_time <= currentHHMM;
          } else if (r.recurrence === "weekly") {
            const [ry, rm, rd] = r.remind_date.split("-").map(Number);

            const targetDow = new Date(ry, rm - 1, rd).getDay();

            isDue =
              r.remind_date <= todayStr &&
              todayDow === targetDow &&
              r.remind_time <= currentHHMM;
          } else if (r.recurrence === "custom_weekdays") {
            isDue =
              r.remind_date <= todayStr &&
              (r.weekdays || []).includes(todayDow) &&
              r.remind_time <= currentHHMM;
          }

          if (!isDue) continue;

          // Prevent repeated notifications
          if (r.last_triggered_at) {
            const lastTriggered = new Date(r.last_triggered_at);

            if (snoozeTime === null) {
              if (r.recurrence === "once") {
                continue;
              }

              if (getLocalDateStr(lastTriggered) === todayStr) {
                continue;
              }
            } else if (lastTriggered.getTime() >= snoozeTime) {
              continue;
            }
          }

          // Save the notification timestamp
          try {
            await apiRequest(`/api/reminders/${r.id}`, {
              method: "PUT",
              body: JSON.stringify({
                last_triggered_at: now.toISOString(),
                snoozed_until: null,
              }),
            });
          } catch (error) {
            console.warn("DayNest reminder update failed:", error);

            continue;
          }

          if (cancelled) break;

          // Display browser notification
          let delivered = false;

          if (supported && Notification.permission === "granted") {
            try {
              new Notification(`DayNest Reminder: ${r.title}`, {
                body: r.description || `Scheduled for ${r.remind_time}`,
                tag: `daynest-reminder-${r.id}`,
                silent: !preferences.reminder_sound,
              });

              delivered = true;
            } catch {
              // Use an in-app notification instead
            }
          }

          if (!delivered) {
            showToast(`Reminder due: ${r.title}`, "info");
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.warn("DayNest reminder check failed:", error);
        }
      } finally {
        checking = false;
      }
    };

    void checkDueReminders();

    const timer = window.setInterval(checkDueReminders, 20000);

    const handleFocus = () => {
      void checkDueReminders();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      cancelled = true;

      window.clearInterval(timer);

      window.removeEventListener("focus", handleFocus);
    };
  }, [
    userId,
    preferences.notifications_enabled,
    preferences.reminder_sound,
    supported,
    showToast,
  ]);

  return (
    <NotificationContext.Provider
      value={{
        permission,
        supported,
        requestPermission,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}

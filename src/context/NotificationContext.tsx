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
import { occurrence, calendarAlerts, type Schedule } from "../../supabase/functions/daynest-push/schedule";
import { supabase } from "../lib/supabase";
import { registerPush } from "../lib/push";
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

  const [pushOwner, setPushOwner] = useState<string | null>(null);

  const supported = typeof window !== "undefined" && "Notification" in window;

  const [permission, setPermission] = useState<PermState>(
    supported ? Notification.permission : "unsupported",
  );

  // Request browser notification permission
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
  }, [supported, userId]);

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

  // Register push notifications when required
  useEffect(() => {
    let cancelled = false;
    let registrationSucceeded = false;

    setPushOwner(null);

    if (
      userId &&
      permission === "granted" &&
      preferences.notifications_enabled
    ) {
      void registerPush(userId)
        .then((registered) => {
          if (!cancelled) {
            setPushOwner(registered ? userId : null);
            registrationSucceeded = registered;
          }
        })
        .catch(console.warn);
    }

    const retry = () => {
      if (!cancelled && !registrationSucceeded && userId && permission === "granted" && preferences.notifications_enabled) {
        void registerPush(userId).then(ok => { if (!cancelled && ok) { registrationSucceeded = true; setPushOwner(userId); } }).catch(console.warn);
      }
    };
    window.addEventListener("online", retry);
    const retryTimer = window.setInterval(retry, 300000);
    return () => {
      cancelled = true;
      window.removeEventListener("online", retry);
      window.clearInterval(retryTimer);
    };
  }, [userId, permission, preferences.notifications_enabled]);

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
        // Registered devices use the server delivery path
        if (pushOwner === userId && permission === "granted") {
          return;
        }

        const data = await apiRequest<{
          reminders: Reminder[];
        }>("/api/reminders");

        if (cancelled) return;

        const now = new Date();
        for (const r of data.reminders) {
          if (cancelled) break;
          if (r.is_completed) continue;
          const due = occurrence(r as unknown as Schedule, now.getTime());
          if (due === null || (r.last_triggered_at && Date.parse(r.last_triggered_at) >= due)) continue;

          // Atomically claim the reminder across tabs/devices
          let claim = supabase
            .from("reminders")
            .update({
              last_triggered_at: now.toISOString(),

            })
            .eq("id", r.id)
            .eq("user_id", userId)
            .eq("status", "pending")
            .eq("updated_at", r.updated_at);

          claim = r.last_triggered_at
            ? claim.eq("last_triggered_at", r.last_triggered_at)
            : claim.is("last_triggered_at", null);

          claim = r.snoozed_until
            ? claim.eq("snoozed_until", r.snoozed_until)
            : claim.is("snoozed_until", null);

          const { data: claimed, error } = await claim
            .select("id")
            .maybeSingle();

          if (error || !claimed) continue;

          if (cancelled) break;

          // Display browser notification
          let delivered = false;

          if (supported && Notification.permission === "granted") {
            try {
              // Respect the user's private mode setting
              const notificationTitle = preferences.private_mode
                ? "DayNest"
                : `DayNest Reminder: ${r.title}`;

              const options = {
                body: preferences.private_mode
                  ? "You have a notification."
                  : r.description || `Scheduled for ${r.remind_time}`,

                tag: `r:${r.id}:${due}`,
                data: { path: "/reminders" },

                silent: !preferences.reminder_sound,
              };

              const registration =
                "serviceWorker" in navigator
                  ? await navigator.serviceWorker.getRegistration()
                  : undefined;

              if (registration?.active) {
                await registration.showNotification(notificationTitle, options);
              } else {
                new Notification(notificationTitle, options);
              }

              delivered = true;
            } catch {
              // Use an in-app notification instead
            }
          }

          // Fallback in-app notification
          if (!delivered) {
            showToast(
              preferences.private_mode
                ? "You have a reminder."
                : `Reminder due: ${r.title}`,
              "info",
            );
          }
        }
        if (cancelled) return;
        const { events } = await apiRequest<{events: {id:string; title:string; description?:string; start_at:string; is_all_day?:boolean; notification_offsets?:number[]}[]}>("/api/calendar/events");
        for (const event of events) {
          for (const alert of calendarAlerts(event, Date.now())) {
            if (cancelled) return;
            const tag = `e:${event.id}:${alert.due}:${alert.offset}`;
            const key = `daynest-calendar:${userId}:${tag}`;
            const deliver = async () => {
              if (cancelled || localStorage.getItem(key)) return;
              localStorage.setItem(key, String(Date.now()));
              const title = preferences.private_mode ? "DayNest" : `Calendar: ${event.title}`;
              const body = preferences.private_mode ? "You have a notification." : (event.description || "Calendar reminder");
              try {
                if (supported && Notification.permission === "granted") {
                  const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
                  const options = {body, tag, silent: !preferences.reminder_sound, data:{path:"/calendar"}};
                  if (reg?.active) await reg.showNotification(title, options);
                  else new Notification(title, options);
                  return;
                }
              } catch { /* use toast */ }
              showToast(title, "info");
            };
            if (navigator.locks) await navigator.locks.request(key, deliver);
            else await deliver();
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

    // Initial reminder check
    void checkDueReminders();

    // Check reminders every 20 seconds
    const timer = window.setInterval(checkDueReminders, 20000);

    const handleFocus = () => {
      void checkDueReminders();
    };

    window.addEventListener("focus", handleFocus);

    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      cancelled = true;

      window.clearInterval(timer);

      window.removeEventListener("focus", handleFocus);

      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [
    userId,
    pushOwner,
    permission,
    preferences.notifications_enabled,
    preferences.reminder_sound,
    preferences.private_mode,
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

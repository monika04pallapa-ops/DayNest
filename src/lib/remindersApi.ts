import { nextOccurrence } from "../../supabase/functions/daynest-push/schedule";
import { supabase } from "./supabase";
import { ApiError } from "./api";

// ==========================================
// DATE AND TIME HELPERS
// ==========================================

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function localTime(date: Date) {
  return `${String(date.getHours()).padStart(
    2,
    "0",
  )}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function toTimestamp(date: string, time: string) {
  if (!date || !time) {
    throw new ApiError("Please select a reminder date and time.", 400);
  }

  const value = new Date(`${date}T${time}`);

  if (Number.isNaN(value.getTime())) {
    throw new ApiError("Invalid reminder date or time.", 400);
  }

  return value.toISOString();
}

// ==========================================
// NORMALIZE REMINDER
// ==========================================

function normalizeReminder(reminder: Record<string, any>) {
  const remindAt = new Date(reminder.remind_at);

  const recurrenceData =
    reminder.recurrence && typeof reminder.recurrence === "object"
      ? reminder.recurrence
      : {};

  const recurrenceType =
    recurrenceData.type === "none" ? "once" : recurrenceData.type || "once";

  return {
    ...reminder,
    description: reminder.description ?? "",
    reminder_type: reminder.reminder_type ?? "custom",
    linked_task_id: reminder.task_id ?? null,
    linked_event_id: reminder.linked_event_id ?? null,
    remind_date: localDate(remindAt),
    remind_time: localTime(remindAt),
    recurrence: recurrenceType,
    weekdays: Array.isArray(recurrenceData.weekdays)
      ? recurrenceData.weekdays
      : [],
    is_completed: reminder.status !== "pending",
    snoozed_until: reminder.snoozed_until ?? null,
  };
}

// ==========================================
// BUILD DATABASE PAYLOAD
// ==========================================

function buildReminderPayload(
  body: Record<string, any>,
  existing?: Record<string, any>,
) {
  const payload: Record<string, any> = {};

  if ("title" in body) {
    const title = String(body.title ?? "").trim();

    if (!title) {
      throw new ApiError("Reminder title is required.", 400);
    }

    payload.title = title;
  }

  if ("description" in body) {
    payload.description = String(body.description ?? "");
  }

  if ("reminder_type" in body) {
    const allowedTypes = ["study", "task", "event", "custom"];

    if (!allowedTypes.includes(body.reminder_type)) {
      throw new ApiError("Invalid reminder type.", 400);
    }

    payload.reminder_type = body.reminder_type;

    if (body.reminder_type !== "task") {
      payload.task_id = null;
    }

    if (body.reminder_type !== "event") {
      payload.linked_event_id = null;
    }
  }

  const effectiveType =
    body.reminder_type ?? existing?.reminder_type ?? "custom";

  if ("linked_task_id" in body) {
    payload.task_id =
      effectiveType === "task" ? body.linked_task_id || null : null;
  }

  if ("linked_event_id" in body) {
    payload.linked_event_id =
      effectiveType === "event" ? body.linked_event_id || null : null;
  }

  if ("remind_date" in body || "remind_time" in body) {
    const previous = existing ? normalizeReminder(existing) : null;

    const date = body.remind_date ?? previous?.remind_date;

    const time = body.remind_time ?? previous?.remind_time;

    payload.remind_at = toTimestamp(date, time);
    payload.schedule_timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    payload.monthly_anchor = Number(date.slice(8,10));
    payload.snoozed_until = null;
  }

  if ("recurrence" in body || "weekdays" in body) {
    const previous = existing ? normalizeReminder(existing) : null;

    const recurrence = body.recurrence ?? previous?.recurrence ?? "once";

    const allowedRecurrences = ["once", "daily", "weekly", "monthly", "custom_weekdays"];

    if (!allowedRecurrences.includes(recurrence)) {
      throw new ApiError("Invalid recurrence type.", 400);
    }

    const rawWeekdays = body.weekdays ?? previous?.weekdays ?? [];

    const weekdays: number[] = Array.isArray(rawWeekdays)
      ? Array.from(
          new Set<number>(
            rawWeekdays.filter(
              (day: unknown): day is number =>
                typeof day === "number" &&
                Number.isInteger(day) &&
                day >= 0 &&
                day <= 6,
            ),
          ),
        ).sort((a, b) => a - b)
      : [];

    if (recurrence === "custom_weekdays" && weekdays.length === 0) {
      throw new ApiError("Please select at least one weekday.", 400);
    }

    payload.recurrence = {
      type: recurrence === "once" ? "none" : recurrence,
      weekdays: recurrence === "custom_weekdays" ? weekdays : [],
    };
  }

  if ("is_completed" in body) {
    if (typeof body.is_completed !== "boolean") {
      throw new ApiError("Invalid completion status.", 400);
    }

    payload.status = body.is_completed ? "completed" : "pending";

    payload.completed_at = body.is_completed ? new Date().toISOString() : null;

    payload.snoozed_until = null;
  }

  // Save notification delivery timestamp
  if ("last_triggered_at" in body) {
    const value = body.last_triggered_at;

    if (value === null) {
      payload.last_triggered_at = null;
    } else {
      if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
        throw new ApiError("Invalid notification timestamp.", 400);
      }

      payload.last_triggered_at = new Date(value).toISOString();
    }
  }

  // Save or clear reminder snooze timestamp
  if ("snoozed_until" in body) {
    const value = body.snoozed_until;

    if (value === null) {
      payload.snoozed_until = null;
    } else {
      if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
        throw new ApiError("Invalid snooze timestamp.", 400);
      }

      payload.snoozed_until = new Date(value).toISOString();
    }
  }

  // Reset notification history when rescheduled
  if (
    "remind_date" in body ||
    "remind_time" in body ||
    "recurrence" in body ||
    "weekdays" in body
  ) {
    payload.last_triggered_at = null;
    payload.snoozed_until = null;
  }

  return payload;
}

// ==========================================
// VERIFY LINKED RECORD OWNERSHIP
// ==========================================

async function verifyLinkedRecords(
  payload: Record<string, any>,
  userId: string,
) {
  if (payload.task_id) {
    const { data, error } = await supabase
      .from("tasks")
      .select("id")
      .eq("id", payload.task_id)
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data) {
      throw new ApiError("The linked task was not found.", 400, error);
    }
  }

  if (payload.linked_event_id) {
    const { data, error } = await supabase
      .from("calendar_events")
      .select("id")
      .eq("id", payload.linked_event_id)
      .eq("user_id", userId)
      .maybeSingle();

    if (error || !data) {
      throw new ApiError(
        "The linked calendar event was not found.",
        400,
        error,
      );
    }
  }
}

// ==========================================
// MAIN REMINDERS API
// ==========================================

export async function remindersApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();

  const route = path.split("?")[0].replace(/\/+$/, "");

  const parts = route.split("/");

  const reminderId = parts[3] || null;
  const action = parts[4] || null;

  // Verify authenticated user

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new ApiError("Please log in to continue.", 401);
  }

  // Parse request body

  let body: Record<string, any> = {};

  if (typeof options.body === "string") {
    try {
      body = JSON.parse(options.body);

      if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw new Error("Invalid body");
      }
    } catch {
      throw new ApiError("Invalid request data.", 400);
    }
  }

  // ========================================
  // GET ALL REMINDERS
  // ========================================

  if (method === "GET" && !reminderId) {
    const { data, error } = await supabase
      .from("reminders")
      .select("*")
      .eq("user_id", user.id)
      .order("remind_at", {
        ascending: true,
      });

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return {
      reminders: (data ?? []).map(normalizeReminder),
    } as T;
  }

  // ========================================
  // CREATE REMINDER
  // ========================================

  if (method === "POST" && !reminderId) {
    const payload = buildReminderPayload(body);

    if (!payload.title || !payload.remind_at) {
      throw new ApiError("Reminder title, date and time are required.", 400);
    }

    await verifyLinkedRecords(payload, user.id);

    const { data, error } = await supabase
      .from("reminders")
      .insert({
        ...payload,
        user_id: user.id,
        status: "pending",
        completed_at: null,
        snoozed_until: null,
      })
      .select()
      .single();

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return {
      reminder: normalizeReminder(data),
    } as T;
  }

  // ========================================
  // UPDATE REMINDER
  // ========================================

  if ((method === "PUT" || method === "PATCH") && reminderId && !action) {
    const { data: existing, error: existingError } = await supabase
      .from("reminders")
      .select("*")
      .eq("id", reminderId)
      .eq("user_id", user.id)
      .single();

    if (existingError || !existing) {
      throw new ApiError("Reminder not found.", 404, existingError);
    }

    const payload = buildReminderPayload(body, existing);
    const recurrence = existing.recurrence?.type;
    if (body.is_completed === true && ["daily","weekly","monthly","custom_weekdays"].includes(recurrence)) {
      const next = nextOccurrence(existing, Date.now());
      if (next === null) throw new ApiError("Invalid recurrence schedule",400);
      Object.assign(payload,{remind_at:new Date(next).toISOString(),status:"pending",completed_at:null,snoozed_until:null,last_triggered_at:null});
    }

    await verifyLinkedRecords(payload, user.id);

    const { data, error } = await supabase
      .from("reminders")
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reminderId)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return {
      reminder: normalizeReminder(data),
    } as T;
  }

  // ========================================
  // SNOOZE REMINDER
  // ========================================

  if (method === "POST" && reminderId && action === "snooze") {
    const minutes = Number(body.minutes);

    if (!Number.isInteger(minutes) || minutes <= 0 || minutes > 1440) {
      throw new ApiError("Invalid snooze duration.", 400);
    }

    const snoozedUntil = new Date(
      Date.now() + minutes * 60 * 1000,
    ).toISOString();

    const { data, error } = await supabase
      .from("reminders")
      .update({
        snoozed_until: snoozedUntil,
        updated_at: new Date().toISOString(),
      })
      .eq("id", reminderId)
      .eq("user_id", user.id)
      .eq("status", "pending")
      .select()
      .single();

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return {
      reminder: normalizeReminder(data),
    } as T;
  }

  // ========================================
  // DELETE REMINDER
  // ========================================

  if (method === "DELETE" && reminderId && !action) {
    const { data, error } = await supabase
      .from("reminders")
      .delete()
      .eq("id", reminderId)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (error || !data) {
      throw new ApiError(error?.message || "Reminder not found.", 400, error);
    }

    return {
      success: true,
    } as T;
  }

  throw new ApiError("Unsupported reminder operation.", 405);
}

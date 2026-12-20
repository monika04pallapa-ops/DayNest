import { supabase } from "./supabase";
import { habitsApiRequest } from "./habitsApi";
import { remindersApiRequest } from "./remindersApi";
import { dashboardApiRequest } from "./dashboardApi";
import { roadmapsApiRequest } from "./roadmapsApi";
import { privacyApiRequest } from "./privacyApi";
import { aiApiRequest } from "./aiApi";

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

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

function toTimestamp(date: string, time?: string | null) {
  const value = new Date(`${date}T${time || "00:00"}`);

  if (Number.isNaN(value.getTime())) {
    throw new ApiError("Invalid date or time.", 400);
  }

  return value.toISOString();
}

// ==========================================
// TASK HELPERS
// ==========================================

function normalizeTask(task: Record<string, any>) {
  const due = task.due_at ? new Date(task.due_at) : null;

  const fallbackDate = due ? localDate(due) : null;
  const fallbackTime = due ? localTime(due) : null;

  return {
    ...task,
    description: task.description ?? "",
    category: task.category ?? "General",
    due_date: task.due_date ?? fallbackDate,
    due_time: task.due_date
      ? (task.due_time?.slice(0, 5) ?? null)
      : (task.due_time?.slice(0, 5) ?? fallbackTime),
    is_completed: task.status === "completed",
  };
}

function buildTaskPayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  const allowedFields = [
    "title",
    "description",
    "priority",
    "category",
    "due_date",
    "due_time",
  ];

  for (const field of allowedFields) {
    if (field in body) {
      payload[field] = body[field];
    }
  }

  if ("due_date" in body) {
    if (body.due_date) {
      payload.due_at = toTimestamp(body.due_date, body.due_time);
    } else {
      payload.due_at = null;
    }
  }

  if ("is_completed" in body) {
    payload.status = body.is_completed ? "completed" : "pending";

    payload.completed_at = body.is_completed ? new Date().toISOString() : null;
  }

  return payload;
}

// ==========================================
// CALENDAR HELPERS
// ==========================================

function normalizeEvent(event: Record<string, any>) {
  const start = new Date(event.start_at);
  const end = event.end_at ? new Date(event.end_at) : null;

  return {
    ...event,
    description: event.description ?? "",
    category: event.category ?? "Event",
    notification_offsets: event.notification_offsets ?? [0],
    event_date: event.is_all_day
      ? event.start_at.slice(0, 10)
      : localDate(start),
    start_time: event.is_all_day ? null : localTime(start),
    end_time: end && !event.is_all_day ? localTime(end) : null,
  };
}

function buildEventPayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  for (const field of ["title", "description", "category"]) {
    if (field in body) {
      payload[field] = body[field];
    }
  }

  if (!body.event_date) {
    throw new ApiError("Please select an event date.", 400);
  }

  if (!body.start_time && body.end_time) {
    throw new ApiError(
      "Please enter a start time before adding an end time.",
      400,
    );
  }

  if ("notification_offsets" in body) {
    if (!Array.isArray(body.notification_offsets) || body.notification_offsets.some((n: number) => ![0,5,10,15,30,60,1440].includes(n))) throw new ApiError("Invalid notification timing.", 400);
    payload.notification_offsets = [...new Set(body.notification_offsets)];
  }
  payload.is_all_day = !body.start_time;
  if (payload.is_all_day) payload.notification_offsets = [];

  payload.start_at = body.start_time
    ? toTimestamp(body.event_date, body.start_time)
    : `${body.event_date}T00:00:00.000Z`;

  payload.end_at = body.end_time
    ? toTimestamp(body.event_date, body.end_time)
    : null;

  if (
    payload.end_at &&
    new Date(payload.end_at).getTime() < new Date(payload.start_at).getTime()
  ) {
    throw new ApiError("End time cannot be earlier than start time.", 400);
  }

  return payload;
}

// ==========================================
// NOTES HELPERS
// ==========================================

function normalizeNote(note: Record<string, any>) {
  return {
    ...note,
    title: note.title ?? "Untitled",
    content: note.content ?? "",
    category: note.category ?? "General",
    note_date: note.note_date ?? null,
    tags: note.tags ?? [],
    is_pinned: note.is_pinned ?? false,
  };
}

function buildNotePayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  const allowedFields = [
    "title",
    "content",
    "category",
    "note_date",
    "tags",
    "color",
    "is_pinned",
  ];

  for (const field of allowedFields) {
    if (field in body) {
      payload[field] = body[field];
    }
  }

  if ("note_date" in body) {
    payload.note_date = body.note_date || null;
  }

  return payload;
}

// ==========================================
// MAIN API CONNECTION
// ==========================================

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const route = path.split("?")[0].replace(/\/+$/, "");

  // ========================================
  // HABITS API CONNECTION
  // ========================================

  if (/^\/api\/habits(?:\/[^/]+(?:\/toggle)?)?$/.test(route)) {
    return habitsApiRequest<T>(path, options);
  }

  // ========================================
  // REMINDERS API CONNECTION
  // ========================================

  if (/^\/api\/reminders(?:\/[^/]+(?:\/snooze)?)?$/.test(route)) {
    return remindersApiRequest<T>(path, options);
  }

  // ========================================
  // DASHBOARD API CONNECTION
  // ========================================

  if (route === "/api/dashboard/summary") {
    return dashboardApiRequest<T>(path, options);
  }

  // ========================================
  // ROADMAPS API CONNECTION
  // ========================================

  if (route === "/api/roadmaps" || route.startsWith("/api/roadmaps/")) {
    return roadmapsApiRequest<T>(path, options);
  }

  // ========================================
  // PRIVACY API CONNECTION
  // ========================================

  if (route === "/api/profile/export") {
    return privacyApiRequest<T>(path, options);
  }

  // ========================================
  // AI API CONNECTION
  // ========================================

  if (
    route === "/api/profile/ai-config" ||
    route === "/api/chat" ||
    route.startsWith("/api/chat/")
  ) {
    return aiApiRequest<T>(path, options);
  }

  // ========================================
  // OTHER API CONNECTIONS
  // ========================================

  const method = (options.method || "GET").toUpperCase();

  const isTaskRoute =
    route === "/api/tasks" || /^\/api\/tasks\/[^/]+$/.test(route);

  const isEventRoute =
    route === "/api/calendar/events" ||
    /^\/api\/calendar\/events\/[^/]+$/.test(route);

  const isNoteRoute =
    route === "/api/notes" || /^\/api\/notes\/[^/]+$/.test(route);

  const isCalendarRoute = route === "/api/calendar";

  if (!isTaskRoute && !isEventRoute && !isNoteRoute && !isCalendarRoute) {
    throw new ApiError(
      "Backend is disconnected. Connect a new backend to enable this feature.",
      503,
    );
  }

  // Verify logged-in user

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new ApiError("Please log in to continue.", 401);
  }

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
  // TASK API
  // ========================================

  if (isTaskRoute) {
    const taskId = route === "/api/tasks" ? null : route.split("/")[3];

    // GET ALL TASKS

    if (method === "GET" && !taskId) {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        tasks: (data ?? []).map(normalizeTask),
      } as T;
    }

    // CREATE TASK

    if (method === "POST" && !taskId) {
      const payload = buildTaskPayload(body);

      const { data, error } = await supabase
        .from("tasks")
        .insert({
          ...payload,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        task: normalizeTask(data),
      } as T;
    }

    // UPDATE TASK

    if ((method === "PUT" || method === "PATCH") && taskId) {
      let updateBody = body;
      if (("due_date" in body) !== ("due_time" in body)) {
        const { data: existing, error: readError } = await supabase.from("tasks")
          .select("due_date,due_time").eq("id", taskId).eq("user_id", user.id).single();
        if (readError || !existing) throw new ApiError("Unable to load task deadline.", 400, readError);
        updateBody = { due_date: existing.due_date, due_time: existing.due_time, ...body };
      }
      const payload = buildTaskPayload(updateBody);

      const { data, error } = await supabase
        .from("tasks")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", taskId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        task: normalizeTask(data),
      } as T;
    }

    // DELETE TASK

    if (method === "DELETE" && taskId) {
      const { data, error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId)
        .eq("user_id", user.id)
        .select("id")
        .single();

      if (error || !data) {
        throw new ApiError(error?.message || "Task not found.", 400, error);
      }

      return {
        success: true,
      } as T;
    }

    throw new ApiError("Unsupported task operation.", 405);
  }

  // ========================================
  // LOAD COMPLETE CALENDAR
  // ========================================

  if (isCalendarRoute && method === "GET") {
    const [eventsResult, tasksResult, notesResult] = await Promise.all([
      supabase
        .from("calendar_events")
        .select("*")
        .eq("user_id", user.id)
        .order("start_at", {
          ascending: true,
        }),

      supabase.from("tasks").select("*").eq("user_id", user.id),

      supabase
        .from("notes")
        .select("*")
        .eq("user_id", user.id)
        .not("note_date", "is", null),
    ]);

    const error = eventsResult.error || tasksResult.error || notesResult.error;

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return {
      events: (eventsResult.data ?? []).map(normalizeEvent),

      tasks: (tasksResult.data ?? [])
        .map(normalizeTask)
        .filter((task) => Boolean(task.due_date)),

      notes: (notesResult.data ?? []).map(normalizeNote),
    } as T;
  }

  // ========================================
  // CALENDAR EVENTS API
  // ========================================

  if (isEventRoute) {
    const eventId =
      route === "/api/calendar/events" ? null : route.split("/")[4];

    // GET EVENTS

    if (method === "GET" && !eventId) {
      const { data, error } = await supabase
        .from("calendar_events")
        .select("*")
        .eq("user_id", user.id)
        .order("start_at", {
          ascending: true,
        });

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        events: (data ?? []).map(normalizeEvent),
      } as T;
    }

    // CREATE EVENT

    if (method === "POST" && !eventId) {
      const payload = buildEventPayload(body);

      const { data, error } = await supabase
        .from("calendar_events")
        .insert({
          ...payload,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        event: normalizeEvent(data),
      } as T;
    }

    // UPDATE EVENT

    if ((method === "PUT" || method === "PATCH") && eventId) {
      const payload = buildEventPayload(body);

      const { data, error } = await supabase
        .from("calendar_events")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", eventId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        event: normalizeEvent(data),
      } as T;
    }

    // DELETE EVENT

    if (method === "DELETE" && eventId) {
      const { data, error } = await supabase
        .from("calendar_events")
        .delete()
        .eq("id", eventId)
        .eq("user_id", user.id)
        .select("id")
        .single();

      if (error || !data) {
        throw new ApiError(error?.message || "Event not found.", 400, error);
      }

      return {
        success: true,
      } as T;
    }

    throw new ApiError("Unsupported calendar event operation.", 405);
  }

  // ========================================
  // NOTES API
  // ========================================

  if (isNoteRoute) {
    const noteId = route === "/api/notes" ? null : route.split("/")[3];

    // GET ALL NOTES

    if (method === "GET" && !noteId) {
      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .eq("user_id", user.id)
        .order("is_pinned", {
          ascending: false,
        })
        .order("updated_at", {
          ascending: false,
        });

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        notes: (data ?? []).map(normalizeNote),
      } as T;
    }

    // CREATE NOTE

    if (method === "POST" && !noteId) {
      const payload = buildNotePayload(body);

      const { data, error } = await supabase
        .from("notes")
        .insert({
          ...payload,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        note: normalizeNote(data),
      } as T;
    }

    // UPDATE NOTE

    if ((method === "PUT" || method === "PATCH") && noteId) {
      const payload = buildNotePayload(body);

      const { data, error } = await supabase
        .from("notes")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", noteId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) {
        throw new ApiError(error.message, 400, error);
      }

      return {
        note: normalizeNote(data),
      } as T;
    }

    // DELETE NOTE

    if (method === "DELETE" && noteId) {
      const { data, error } = await supabase
        .from("notes")
        .delete()
        .eq("id", noteId)
        .eq("user_id", user.id)
        .select("id")
        .single();

      if (error || !data) {
        throw new ApiError(error?.message || "Note not found.", 400, error);
      }

      return {
        success: true,
      } as T;
    }

    throw new ApiError("Unsupported note operation.", 405);
  }

  throw new ApiError("Unsupported API operation.", 405);
}

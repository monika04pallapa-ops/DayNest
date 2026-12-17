import { supabase } from "./supabase";
import { ApiError } from "./api";

// ==========================================
// DATE HELPERS
// ==========================================

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function validDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError("Invalid habit date.", 400);
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiError("Invalid habit date.", 400);
  }

  return value;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function getWeekday(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

function isScheduled(habit: Record<string, any>, date: string) {
  if (habit.frequency === "daily") {
    return true;
  }

  const weekdays = habit.weekdays ?? [1, 2, 3, 4, 5];

  return weekdays.includes(getWeekday(date));
}

// ==========================================
// HABIT PAYLOAD
// ==========================================

function buildHabitPayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  if ("title" in body) {
    const title = String(body.title ?? "").trim();

    if (!title) {
      throw new ApiError("Habit title is required.", 400);
    }

    payload.name = title;
  }

  if ("description" in body) {
    payload.description = body.description ?? "";
  }

  if ("category" in body) {
    payload.category = String(body.category ?? "").trim() || "Personal";
  }

  if ("reminder_time" in body) {
    payload.reminder_time = body.reminder_time || null;
  }

  if ("frequency" in body) {
    if (body.frequency !== "daily" && body.frequency !== "weekdays") {
      throw new ApiError("Invalid habit frequency.", 400);
    }

    payload.frequency = body.frequency === "daily" ? "daily" : "custom";
  }

  if (body.frequency === "daily") {
    payload.weekdays = [0, 1, 2, 3, 4, 5, 6];
  } else if ("weekdays" in body) {
    if (
      !Array.isArray(body.weekdays) ||
      body.weekdays.length === 0 ||
      body.weekdays.some(
        (day: unknown) =>
          typeof day !== "number" ||
          !Number.isInteger(day) ||
          day < 0 ||
          day > 6,
      )
    ) {
      throw new ApiError("Please select at least one valid weekday.", 400);
    }

    payload.weekdays = [...new Set(body.weekdays)].sort();
  }

  if ("status" in body) {
    if (body.status !== "active" && body.status !== "paused") {
      throw new ApiError("Invalid habit status.", 400);
    }

    payload.status = body.status;
  }

  return payload;
}

// ==========================================
// HABIT STATISTICS
// ==========================================

function normalizeHabit(
  habit: Record<string, any>,
  logs: Record<string, any>[],
  today: string,
) {
  const createdDate = localDate(new Date(habit.created_at));

  const completedDates = new Set<string>(
    logs
      .filter(
        (log) =>
          log.habit_id === habit.id &&
          log.completed_count >= (habit.target_count || 1) &&
          log.log_date <= today,
      )
      .map((log) => log.log_date),
  );

  const scheduled = (date: string) =>
    date >= createdDate && isScheduled(habit, date);

  const weeklyDates = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, index - 6);

    return {
      date,
      completed: completedDates.has(date),
    };
  });

  function calculateProgress(days: number) {
    let total = 0;
    let completed = 0;

    for (let i = 0; i < days; i++) {
      const date = shiftDate(today, -i);

      if (scheduled(date)) {
        total++;

        if (completedDates.has(date)) {
          completed++;
        }
      }
    }

    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }

  // Best streak

  let bestStreak = 0;
  let runningStreak = 0;
  let cursor = createdDate;

  while (cursor <= today) {
    if (scheduled(cursor)) {
      if (completedDates.has(cursor)) {
        runningStreak++;
        bestStreak = Math.max(bestStreak, runningStreak);
      } else {
        runningStreak = 0;
      }
    }

    cursor = shiftDate(cursor, 1);
  }

  // Current streak

  let currentStreak = 0;
  cursor = today;

  // An unfinished current day does not break
  // the previous streak until the day ends.

  if (!completedDates.has(today)) {
    cursor = shiftDate(today, -1);
  }

  while (cursor >= createdDate) {
    if (scheduled(cursor)) {
      if (completedDates.has(cursor)) {
        currentStreak++;
      } else {
        break;
      }
    }

    cursor = shiftDate(cursor, -1);
  }

  return {
    ...habit,
    title: habit.name,
    description: habit.description ?? "",
    category: habit.category ?? "Personal",

    reminder_time: habit.reminder_time?.slice(0, 5) ?? null,

    frequency: habit.frequency === "daily" ? "daily" : "weekdays",

    weekdays:
      habit.frequency === "daily"
        ? [0, 1, 2, 3, 4, 5, 6]
        : (habit.weekdays ?? [1, 2, 3, 4, 5]),

    status: habit.status ?? "active",

    completedToday: completedDates.has(today),

    isScheduledToday: scheduled(today),

    currentStreak,
    bestStreak,
    weeklyDates,

    weeklyProgress: calculateProgress(7),

    monthlyProgress: calculateProgress(30),
  };
}

// ==========================================
// LOAD HABITS AND COMPLETION HISTORY
// ==========================================

async function loadHabits(userId: string, today: string) {
  const { data: habits, error: habitError } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId)
    .eq("is_archived", false)
    .order("created_at", {
      ascending: false,
    });

  if (habitError) {
    throw new ApiError(habitError.message, 400, habitError);
  }

  const logs: Record<string, any>[] = [];
  const pageSize = 500;

  // Retrieve all completion history in batches.

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from("habit_logs")
      .select("*")
      .eq("user_id", userId)
      .lte("log_date", today)
      .order("log_date", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    logs.push(...(data ?? []));

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return {
    habits: (habits ?? []).map((habit) => normalizeHabit(habit, logs, today)),
  };
}

// ==========================================
// HABITS API ROUTES
// ==========================================

export async function habitsApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();

  const url = new URL(path, window.location.origin);

  const route = url.pathname.replace(/\/+$/, "");
  const parts = route.split("/");
  const habitId = parts[3] || null;
  const isToggle = parts[4] === "toggle";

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

  const today = validDate(
    url.searchParams.get("date") || body.today || body.localDate || localDate(),
  );

  // GET: Retrieve habits

  if (method === "GET" && !habitId) {
    return (await loadHabits(user.id, today)) as T;
  }

  // POST: Create habit

  if (method === "POST" && !habitId) {
    const payload = buildHabitPayload(body);

    const { error } = await supabase.from("habits").insert({
      ...payload,
      user_id: user.id,
      status: "active",
      target_count: 1,
      is_archived: false,
    });

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return (await loadHabits(user.id, today)) as T;
  }

  // PUT or PATCH: Edit, pause or resume

  if ((method === "PUT" || method === "PATCH") && habitId && !isToggle) {
    const payload = buildHabitPayload(body);

    const { error } = await supabase
      .from("habits")
      .update({
        ...payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", habitId)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return (await loadHabits(user.id, today)) as T;
  }

  // POST: Toggle daily completion

  if (method === "POST" && habitId && isToggle) {
    const targetDate = validDate(body.date || today);

    if (targetDate > today) {
      throw new ApiError("Future dates cannot be completed.", 400);
    }

    const { data: habit, error: habitError } = await supabase
      .from("habits")
      .select("*")
      .eq("id", habitId)
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .single();

    if (habitError || !habit) {
      throw new ApiError("Habit not found.", 404);
    }

    if (habit.status === "paused") {
      throw new ApiError("Resume this habit before completing it.", 400);
    }

    const createdDate = localDate(new Date(habit.created_at));

    if (targetDate < createdDate) {
      throw new ApiError("This date is before the habit was created.", 400);
    }

    const { data: existingLog, error: logError } = await supabase
      .from("habit_logs")
      .select("*")
      .eq("habit_id", habitId)
      .eq("user_id", user.id)
      .eq("log_date", targetDate)
      .maybeSingle();

    if (logError) {
      throw new ApiError(logError.message, 400, logError);
    }

    const targetCount = habit.target_count || 1;

    if (existingLog && existingLog.completed_count >= targetCount) {
      // Undo completion

      const { error } = await supabase
        .from("habit_logs")
        .update({
          completed_count: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingLog.id)
        .eq("user_id", user.id);

      if (error) {
        throw new ApiError(error.message, 400, error);
      }
    } else {
      // Complete habit

      if (!isScheduled(habit, targetDate)) {
        throw new ApiError("This habit is not scheduled for that day.", 400);
      }

      const { error } = await supabase.from("habit_logs").upsert(
        {
          habit_id: habitId,
          user_id: user.id,
          log_date: targetDate,
          completed_count: targetCount,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "habit_id,log_date",
        },
      );

      if (error) {
        throw new ApiError(error.message, 400, error);
      }
    }

    return (await loadHabits(user.id, today)) as T;
  }

  // DELETE: Remove habit

  if (method === "DELETE" && habitId && !isToggle) {
    const { error } = await supabase
      .from("habits")
      .delete()
      .eq("id", habitId)
      .eq("user_id", user.id)
      .select("id")
      .single();

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    return { success: true } as T;
  }

  throw new ApiError("Unsupported habit operation.", 405);
}

import { supabase } from "./supabase";
import { ApiError, apiRequest } from "./api";
import type {
  DashboardSummary,
  Task,
  Habit,
  CalendarEvent,
  Reminder,
} from "../types";

// ==========================================
// DATE HELPERS
// ==========================================

function localDate(date = new Date()) {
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

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError("Invalid dashboard date.", 400);
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiError("Invalid dashboard date.", 400);
  }

  return value;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}

function timestampDate(value?: string | null) {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return localDate(date);
}

function percentage(completed: number, total: number) {
  if (total <= 0) return 0;

  return Math.min(100, Math.max(0, Math.round((completed / total) * 100)));
}

// ==========================================
// LOAD ROADMAP DATA
// ==========================================

async function loadRoadmapData(
  table: "roadmaps" | "roadmap_topics",
  userId: string,
) {
  const rows: Record<string, any>[] = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new ApiError(error.message, 400, error);
    }

    rows.push(...(data ?? []));

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return rows;
}

// ==========================================
// MAIN DASHBOARD API
// ==========================================

export async function dashboardApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();

  if (method !== "GET") {
    throw new ApiError("Unsupported dashboard operation.", 405);
  }

  const url = new URL(path, window.location.origin);

  const today = validDate(url.searchParams.get("date") || localDate());

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new ApiError("Please log in to continue.", 401);
  }

  // ========================================
  // LOAD EXISTING FEATURE DATA
  // ========================================

  const [
    tasksResult,
    habitsResult,
    eventsResult,
    remindersResult,
    roadmapRows,
    topicRows,
  ] = await Promise.all([
    apiRequest<{ tasks: Task[] }>("/api/tasks"),

    apiRequest<{ habits: Habit[] }>(
      `/api/habits?date=${encodeURIComponent(today)}`,
    ),

    apiRequest<{ events: CalendarEvent[] }>("/api/calendar/events"),

    apiRequest<{ reminders: Reminder[] }>("/api/reminders"),

    loadRoadmapData("roadmaps", user.id),

    loadRoadmapData("roadmap_topics", user.id),
  ]);

  const tasks = tasksResult.tasks ?? [];
  const habits = habitsResult.habits ?? [];
  const events = eventsResult.events ?? [];
  const reminders = remindersResult.reminders ?? [];

  // ========================================
  // TASK STATISTICS
  // ========================================

  const completedTasks = tasks.filter((task) => task.is_completed);

  const pendingTasks = tasks.filter(
    (task) =>
      !task.is_completed &&
      (task as Task & { status?: string }).status !== "cancelled",
  );

  const highPriorityPending = pendingTasks
    .filter((task) => task.priority === "high")
    .sort((a, b) =>
      (a.due_date || "9999-12-31").localeCompare(b.due_date || "9999-12-31"),
    )
    .slice(0, 5);

  const tasksDueToday = [...completedTasks, ...pendingTasks].filter(
    (task) => task.due_date === today,
  );

  const tasksDueTodayCompleted = tasksDueToday.filter(
    (task) => task.is_completed,
  ).length;

  // ========================================
  // HABIT STATISTICS
  // ========================================

  const todaysHabits = habits
    .filter((habit) => habit.status === "active" && habit.isScheduledToday)
    .sort((a, b) =>
      (a.reminder_time || "99:99").localeCompare(b.reminder_time || "99:99"),
    );

  const doneToday = todaysHabits.filter((habit) => habit.completedToday).length;

  // ========================================
  // UPCOMING CALENDAR EVENTS
  // ========================================

  const upcomingEvents = events
    .filter((event) => event.event_date >= today)
    .sort((a, b) => {
      const first = `${a.event_date}T${a.start_time || "00:00"}`;

      const second = `${b.event_date}T${b.start_time || "00:00"}`;

      return first.localeCompare(second);
    })
    .slice(0, 10);

  // ========================================
  // UPCOMING REMINDERS
  // ========================================

  const now = Date.now();

  const upcomingReminders = reminders
    .filter(
      (reminder) =>
        !reminder.is_completed &&
        (reminder as Reminder & { status?: string }).status !== "cancelled",
    )
    .map((reminder) => {
      const scheduledAt = new Date(
        `${reminder.remind_date}T${reminder.remind_time}`,
      ).getTime();

      const snoozedAt = reminder.snoozed_until
        ? new Date(reminder.snoozed_until).getTime()
        : 0;

      const effectiveTime = Math.max(scheduledAt, snoozedAt);

      const effectiveDate = new Date(effectiveTime);

      return {
        reminder: {
          ...reminder,
          remind_date: localDate(effectiveDate),
          remind_time: localTime(effectiveDate),
        },
        effectiveTime,
      };
    })
    .filter((item) => item.effectiveTime >= now)
    .sort((a, b) => a.effectiveTime - b.effectiveTime)
    .slice(0, 10)
    .map((item) => item.reminder);

  // ========================================
  // ROADMAP STATISTICS
  // ========================================

  const roadmapIds = new Set(roadmapRows.map((roadmap) => roadmap.id));

  const topics = topicRows.filter((topic) => roadmapIds.has(topic.roadmap_id));

  const completedTopics = topics.filter(
    (topic) => topic.status === "completed",
  );

  const roadmapItems = roadmapRows.map((roadmap) => {
    const roadmapTopics = topics.filter(
      (topic) => topic.roadmap_id === roadmap.id,
    );

    const completed = roadmapTopics.filter(
      (topic) => topic.status === "completed",
    ).length;

    return {
      id: roadmap.id,
      title: roadmap.title,
      category: roadmap.category ?? "General",
      totalTopics: roadmapTopics.length,
      completedTopics: completed,
      progressPercent: percentage(completed, roadmapTopics.length),
    };
  });

  const topicsDueToday = topics.filter((topic) => topic.target_date === today);

  const topicsDueTodayCompleted = topicsDueToday.filter(
    (topic) => topic.status === "completed",
  ).length;

  // ========================================
  // DAILY PRODUCTIVITY
  // ========================================

  const totalDailyGoals =
    tasksDueToday.length + todaysHabits.length + topicsDueToday.length;

  const completedDailyGoals =
    tasksDueTodayCompleted + doneToday + topicsDueTodayCompleted;

  const productivityPercent = percentage(completedDailyGoals, totalDailyGoals);

  // ========================================
  // LAST 7 DAYS ACTIVITY
  // ========================================

  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, index - 6);

    const tasksCompleted = completedTasks.filter(
      (task) => timestampDate(task.completed_at) === date,
    ).length;

    const habitsCompleted = habits.filter((habit) =>
      habit.weeklyDates?.some(
        (entry) => entry.date === date && entry.completed,
      ),
    ).length;

    const learningPoints = completedTopics.filter(
      (topic) => timestampDate(topic.completed_at) === date,
    ).length;

    const label = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
      weekday: "short",
    });

    return {
      date,
      label,
      tasksCompleted,
      habitsCompleted,
      learningPoints,
    };
  });

  // ========================================
  // WEEKLY MOTIVATION ACHIEVEMENTS
  // ========================================

  const weeklyHighlights = {
    tasksDone: weeklyActivity.reduce(
      (total, day) => total + day.tasksCompleted,
      0,
    ),

    habitsDone: weeklyActivity.reduce(
      (total, day) => total + day.habitsCompleted,
      0,
    ),

    learningTopicsDone: weeklyActivity.reduce(
      (total, day) => total + day.learningPoints,
      0,
    ),
  };

  // ========================================
  // FINAL DASHBOARD RESPONSE
  // ========================================

  const summary: DashboardSummary = {
    date: today,

    tasks: {
      total: completedTasks.length + pendingTasks.length,
      completed: completedTasks.length,
      pending: pendingTasks.length,
      highPriorityPending,
    },

    habits: {
      todaysHabits,
      doneToday,
      totalToday: todaysHabits.length,
    },

    upcomingEvents,

    upcomingReminders,

    roadmaps: {
      items: roadmapItems,

      overallProgress: percentage(completedTopics.length, topics.length),

      completedTopics: completedTopics.length,

      totalTopics: topics.length,
    },

    productivityPercent,

    weeklyActivity,

    weeklyHighlights,
  };

  return summary as T;
}

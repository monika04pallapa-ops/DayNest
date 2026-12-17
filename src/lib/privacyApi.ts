import { supabase } from "./supabase";
import { ApiError } from "./api";

// ==========================================
// PERSONAL DATA EXPORT CONFIGURATION
// ==========================================

const PAGE_SIZE = 500;

const EXPORT_TABLES = [
  {
    table: "profiles",
    ownerColumn: "id",
    orderColumn: "id",
    columns: "id, full_name, avatar_url, bio, timezone, created_at, updated_at",
  },
  {
    table: "user_preferences",
    ownerColumn: "user_id",
    orderColumn: "user_id",
    columns:
      "user_id, theme, color_mode, notifications_enabled, reminder_sound, default_snooze_minutes, daily_summary_enabled, private_mode, dashboard_layout, created_at, updated_at",
  },
  {
    table: "tasks",
    columns:
      "id, user_id, title, description, priority, status, category, due_at, due_date, due_time, completed_at, created_at, updated_at",
  },
  {
    table: "calendar_events",
    columns:
      "id, user_id, title, description, start_at, end_at, is_all_day, location, color, category, created_at, updated_at",
  },
  {
    table: "notes",
    columns:
      "id, user_id, title, content, tags, color, is_pinned, category, note_date, created_at, updated_at",
  },
  {
    table: "habits",
    columns:
      "id, user_id, name, description, frequency, target_count, color, icon, is_archived, category, reminder_time, weekdays, status, created_at, updated_at",
  },
  {
    table: "habit_logs",
    columns:
      "id, habit_id, user_id, log_date, completed_count, notes, created_at, updated_at",
  },
  {
    table: "reminders",
    columns:
      "id, user_id, task_id, title, description, remind_at, recurrence, status, snoozed_until, completed_at, reminder_type, linked_event_id, last_triggered_at, created_at, updated_at",
  },
  {
    table: "roadmaps",
    columns:
      "id, user_id, title, description, status, progress, category, target_date, created_at, updated_at",
  },
  {
    table: "roadmap_topics",
    columns:
      "id, roadmap_id, user_id, title, description, status, position, completed_at, learning_notes, target_date, created_at, updated_at",
  },
  {
    table: "roadmap_subtasks",
    columns:
      "id, topic_id, user_id, title, is_completed, position, completed_at, created_at, updated_at",
  },
  {
    table: "learning_activity_logs",
    columns:
      "id, user_id, roadmap_id, topic_id, activity_type, description, duration_minutes, activity_at, created_at",
  },
  {
    table: "motivational_quotes",
    columns: "id, user_id, quote, author, category, is_favorite, created_at",
  },
  {
    table: "ai_conversations",
    columns: "id,user_id,assistant_type,title,created_at,updated_at",
  },
  {
    table: "ai_messages",
    columns: "id, conversation_id, user_id, role, content, created_at",
  },
];

// ==========================================
// PAGINATED USER DATA RETRIEVAL
// ==========================================

async function fetchOwnedRecords(
  table: string,
  columns: string,
  userId: string,
  ownerColumn = "user_id",
  orderColumn = "id",
): Promise<unknown[]> {
  const records: unknown[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .eq(ownerColumn, userId)
      .order(orderColumn, { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      throw new ApiError(`Unable to export ${table}: ${error.message}`, 400);
    }

    const page = data ?? [];

    if (page.length === 0) {
      break;
    }

    records.push(...page);
    offset += page.length;
  }

  return records;
}

// ==========================================
// PRIVACY API CONNECTION
// ==========================================

export async function privacyApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const route = path.split("?")[0].replace(/\/+$/, "");
  const method = (options.method || "GET").toUpperCase();

  if (route !== "/api/profile/export") {
    throw new ApiError("Unsupported privacy operation.", 404);
  }

  if (method !== "GET") {
    throw new ApiError("Unsupported export method.", 405);
  }

  // Verify the authenticated user.

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new ApiError("Please log in to export your data.", 401);
  }

  const exportedData: Record<string, unknown[]> = {};
  const recordCounts: Record<string, number> = {};

  // Retrieve only records belonging to this user.

  for (const config of EXPORT_TABLES) {
    const records = await fetchOwnedRecords(
      config.table,
      config.columns,
      user.id,
      config.ownerColumn ?? "user_id",
      config.orderColumn ?? "id",
    );

    exportedData[config.table] = records;
    recordCounts[config.table] = records.length;
  }

  // Confirm that the account has not changed
  // during the export process.

  const {
    data: { user: currentUser },
    error: verificationError,
  } = await supabase.auth.getUser();

  if (verificationError || !currentUser || currentUser.id !== user.id) {
    throw new ApiError(
      "Your session changed during export. Please try again.",
      401,
    );
  }

  const totalRecords = Object.values(recordCounts).reduce(
    (total, count) => total + count,
    0,
  );

  return {
    application: "DayNest",
    export_version: 2,
    exported_at: new Date().toISOString(),

    account: {
      id: user.id,
      email: user.email ?? null,
      email_verified: Boolean(user.email_confirmed_at),
      created_at: user.created_at,
    },

    summary: {
      tables_exported: EXPORT_TABLES.length,
      total_records: totalRecords,
      record_counts: recordCounts,
    },

    export_scope: {
      excluded_database_fields: [
        {
          table: "user_preferences",
          column: "settings",
          reason:
            "Unreviewed nested configuration excluded for privacy and security.",
        },
        {
          table: "learning_activity_logs",
          column: "metadata",
          reason:
            "Unreviewed nested metadata excluded for privacy and security.",
        },
      ],
      authentication_credentials_included: false,
      api_key_configuration_included: false,
    },

    data: exportedData,
  } as T;
}

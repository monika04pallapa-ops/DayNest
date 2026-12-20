import { supabase } from "./supabase";
import { ApiError } from "./api";
import { ROADMAP_TEMPLATES } from "./roadmapTemplates";
import type { Roadmap, RoadmapTemplate } from "../types";

// ==========================================
// DATE HELPERS
// ==========================================

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function validDate(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError("Invalid date.", 400);
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiError("Invalid date.", 400);
  }

  return value;
}

function optionalDate(value: unknown) {
  return value ? validDate(value) : null;
}

function requiredTitle(value: unknown) {
  const title = String(value ?? "").trim();

  if (!title) {
    throw new ApiError("Title is required.", 400);
  }

  return title;
}

function checkError(error: any) {
  if (error) {
    throw new ApiError(error.message, 400, error);
  }
}

// ==========================================
// LOAD USER-OWNED DATABASE ROWS
// ==========================================

async function loadRows(
  table: string,
  userId: string,
  field?: string,
  value?: string,
) {
  const rows: Record<string, any>[] = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    let query = supabase.from(table).select("*").eq("user_id", userId);

    if (field && value) {
      query = query.eq(field, value);
    }

    const { data, error } = await query
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    checkError(error);

    rows.push(...(data ?? []));

    if (!data || data.length < pageSize) {
      break;
    }
  }

  return rows;
}

// ==========================================
// NORMALIZE ROADMAP DATA
// ==========================================

function normalizeRoadmap(
  roadmap: Record<string, any>,
  topics: Record<string, any>[],
  subtasks: Record<string, any>[],
): Roadmap {
  const normalizedTopics = topics
    .filter((topic) => topic.roadmap_id === roadmap.id)
    .sort((a, b) => a.position - b.position)
    .map((topic) => ({
      ...topic,
      id: topic.id,
      roadmap_id: topic.roadmap_id,
      title: topic.title,
      description: topic.description ?? "",
      learning_notes: topic.learning_notes ?? "",
      target_date: topic.target_date ?? null,
      is_completed: topic.status === "completed",
      completed_at: topic.completed_at ?? null,
      order_index: topic.position ?? 0,

      subtasks: subtasks
        .filter((sub) => sub.topic_id === topic.id)
        .sort((a, b) => a.position - b.position)
        .map((sub) => ({
          ...sub,
          id: sub.id,
          topic_id: sub.topic_id,
          title: sub.title,
          is_completed: Boolean(sub.is_completed),
          completed_at: sub.completed_at ?? null,
          order_index: sub.position ?? 0,
        })),
    }));

  for (const topic of normalizedTopics) {
    if (topic.subtasks.length) topic.is_completed = topic.subtasks.every(s => s.is_completed);
  }
  const units = normalizedTopics.reduce((n,t) => n + (t.subtasks.length || 1), 0);
  const done = normalizedTopics.reduce((n,t) => n + (t.subtasks.length ? t.subtasks.filter(s => s.is_completed).length : Number(t.is_completed)), 0);
  const totalTopics = normalizedTopics.length;

  const completedTopics = normalizedTopics.filter(
    (topic) => topic.is_completed,
  ).length;

  const progressPercent =
    units > 0 ? Math.round(done / units * 100) : 0;

  return {
    ...roadmap,
    id: roadmap.id,
    user_id: roadmap.user_id,
    title: roadmap.title,
    category: roadmap.category ?? "Custom",
    description: roadmap.description ?? "",
    target_date: roadmap.target_date ?? null,
    created_at: roadmap.created_at,
    updated_at: roadmap.updated_at,
    topics: normalizedTopics,
    totalTopics,
    completedTopics,
    progressPercent,
  };
}

// ==========================================
// LEARNING STREAK
// ==========================================

function calculateLearningStreak(roadmaps: Roadmap[], today: string) {
  const completedDates = new Set<string>();

  function addCompletion(timestamp: string | null) {
    if (!timestamp) return;

    const date = new Date(timestamp);

    if (!Number.isNaN(date.getTime())) {
      const day = localDate(date);

      if (day <= today) {
        completedDates.add(day);
      }
    }
  }

  for (const roadmap of roadmaps) {
    for (const topic of roadmap.topics) {
      if (topic.is_completed) {
        addCompletion(topic.completed_at);
      }

      for (const subtask of topic.subtasks) {
        if (subtask.is_completed) {
          addCompletion(subtask.completed_at);
        }
      }
    }
  }

  let streak = 0;
  let cursor = today;

  if (!completedDates.has(cursor)) {
    cursor = shiftDate(cursor, -1);
  }

  while (completedDates.has(cursor)) {
    streak++;
    cursor = shiftDate(cursor, -1);
  }

  return streak;
}

// ==========================================
// LOAD ALL ROADMAPS
// ==========================================

async function loadRoadmaps(userId: string, today: string) {
  const [roadmaps, topics, subtasks] = await Promise.all([
    loadRows("roadmaps", userId),
    loadRows("roadmap_topics", userId),
    loadRows("roadmap_subtasks", userId),
  ]);

  const normalized = roadmaps
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((roadmap) => normalizeRoadmap(roadmap, topics, subtasks));

  return {
    roadmaps: normalized,
    learningStreak: calculateLearningStreak(normalized, today),
  };
}

// ==========================================
// OWNERSHIP VERIFICATION
// ==========================================

async function getOwnedRow(table: string, id: string, userId: string) {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  checkError(error);

  if (!data) {
    throw new ApiError("Record not found.", 404);
  }

  return data;
}

// ==========================================
// LOAD ONE ROADMAP
// ==========================================

async function loadOneRoadmap(roadmapId: string, userId: string) {
  const roadmap = await getOwnedRow("roadmaps", roadmapId, userId);

  const [topics, subtasks] = await Promise.all([
    loadRows("roadmap_topics", userId, "roadmap_id", roadmapId),
    loadRows("roadmap_subtasks", userId),
  ]);

  return normalizeRoadmap(roadmap, topics, subtasks);
}

// ==========================================
// UPDATE DATABASE PROGRESS
// ==========================================

async function refreshRoadmap(roadmapId: string, userId: string) {
  const roadmap = await loadOneRoadmap(roadmapId, userId);

  for (const topic of roadmap.topics) {
    if (!topic.subtasks.length) continue;
    const raw = await getOwnedRow("roadmap_topics", topic.id, userId);
    if ((raw.status === "completed") !== topic.is_completed) {
      const { error } = await supabase.from("roadmap_topics").update({status: topic.is_completed ? "completed" : "pending", completed_at: topic.is_completed ? new Date().toISOString() : null}).eq("id",topic.id).eq("user_id",userId);
      checkError(error);
    }
  }
  const { error } = await supabase
    .from("roadmaps")
    .update({
      progress: roadmap.progressPercent,
      updated_at: new Date().toISOString(),
    })
    .eq("id", roadmapId)
    .eq("user_id", userId)
    .select("id")
    .single();

  checkError(error);

  return {
    roadmap: await loadOneRoadmap(roadmapId, userId),
  };
}

// ==========================================
// BUILD PAYLOADS
// ==========================================

function buildRoadmapPayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  if ("title" in body) {
    payload.title = requiredTitle(body.title);
  }

  if ("category" in body) {
    payload.category = String(body.category ?? "").trim() || "Custom";
  }

  if ("description" in body) {
    payload.description = String(body.description ?? "");
  }

  if ("target_date" in body) {
    payload.target_date = optionalDate(body.target_date);
  }

  return payload;
}

function buildTopicPayload(body: Record<string, any>) {
  const payload: Record<string, any> = {};

  if ("title" in body) {
    payload.title = requiredTitle(body.title);
  }

  if ("description" in body) {
    payload.description = String(body.description ?? "");
  }

  if ("learning_notes" in body) {
    payload.learning_notes = String(body.learning_notes ?? "");
  }

  if ("target_date" in body) {
    payload.target_date = optionalDate(body.target_date);
  }

  if ("is_completed" in body) {
    if (typeof body.is_completed !== "boolean") {
      throw new ApiError("Invalid completion status.", 400);
    }

    payload.status = body.is_completed ? "completed" : "pending";

    payload.completed_at = body.is_completed ? new Date().toISOString() : null;
  }

  return payload;
}

// ==========================================
// IMPORT TEXT OR MARKDOWN
// ==========================================

function parseImportedRoadmap(rawText: unknown): RoadmapTemplate["topics"] {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new ApiError("Please enter roadmap content.", 400);
  }

  if (rawText.length > 100000) {
    throw new ApiError("Roadmap text is too large.", 400);
  }

  const topics: RoadmapTemplate["topics"] = [];

  let currentTopic: RoadmapTemplate["topics"][number] | null = null;

  function addTopic(title: string) {
    currentTopic = {
      title: requiredTitle(title),
      description: "",
      subtasks: [],
    };

    topics.push(currentTopic);
  }

  const lines = rawText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    // Markdown headings

    const heading = line.match(/^#{1,6}\s+(.+)$/);

    if (heading) {
      addTopic(heading[1]);
      continue;
    }

    // Numbered topics

    const numbered = line.match(/^\d+[.)]\s+(.+)$/);

    if (numbered && !/^\s{2,}/.test(rawLine)) {
      addTopic(numbered[1]);
      continue;
    }

    // Bullet points and checkboxes

    const bullet = line.match(/^[-*+]\s+(?:\[[ xX]\]\s*)?(.+)$/);

    if (bullet) {
      if (!currentTopic) {
        addTopic("Learning Steps");
      }

      currentTopic!.subtasks.push(bullet[1]);
      continue;
    }

    // Indented numbered steps

    if (numbered && topics.length > 0) {
      topics[topics.length - 1].subtasks.push(numbered[1]);
      continue;
    }

    // Plain text becomes a topic

    addTopic(line);
  }

  if (topics.length === 0) {
    throw new ApiError("No learning topics were found.", 400);
  }

  if (
    topics.length > 200 ||
    topics.some((topic) => topic.subtasks.length > 200)
  ) {
    throw new ApiError("Please import a smaller roadmap.", 400);
  }

  return topics;
}

// ==========================================
// CREATE ROADMAP WITH OPTIONAL TOPICS
// ==========================================

async function createRoadmap(
  userId: string,
  body: Record<string, any>,
  topics: RoadmapTemplate["topics"] = [],
) {
  const payload = buildRoadmapPayload(body);

  const { data: roadmap, error } = await supabase
    .from("roadmaps")
    .insert({
      ...payload,
      title: requiredTitle(body.title),
      user_id: userId,
      status: "active",
      progress: 0,
    })
    .select()
    .single();

  checkError(error);

  if (!roadmap) {
    throw new ApiError("Failed to create roadmap.", 400);
  }

  try {
    if (topics.length > 0) {
      const topicRows = topics.map((topic, index) => ({
        roadmap_id: roadmap.id,
        user_id: userId,
        title: requiredTitle(topic.title),
        description: topic.description ?? "",
        learning_notes: "",
        status: "pending",
        position: index,
      }));

      const { data: insertedTopics, error: topicError } = await supabase
        .from("roadmap_topics")
        .insert(topicRows)
        .select();

      checkError(topicError);

      const subtaskRows: Record<string, any>[] = [];

      for (const inserted of insertedTopics ?? []) {
        const source = topics[inserted.position];

        if (!source) continue;

        source.subtasks.forEach((title, index) => {
          subtaskRows.push({
            topic_id: inserted.id,
            user_id: userId,
            title: requiredTitle(title),
            is_completed: false,
            position: index,
          });
        });
      }

      if (subtaskRows.length > 0) {
        const { error: subtaskError } = await supabase
          .from("roadmap_subtasks")
          .insert(subtaskRows);

        checkError(subtaskError);
      }
    }
  } catch (err) {
    // Attempt to remove an incomplete import.

    const { error: cleanupError } = await supabase
      .from("roadmaps")
      .delete()
      .eq("id", roadmap.id)
      .eq("user_id", userId);

    if (cleanupError) {
      throw new ApiError(
        "Import failed and automatic cleanup failed. Check your roadmaps before retrying.",
        500,
        cleanupError,
      );
    }

    throw err;
  }

  return {
    roadmap: await loadOneRoadmap(roadmap.id, userId),
  };
}

// ==========================================
// GET NEXT POSITION
// ==========================================

async function nextPosition(
  table: string,
  parentField: string,
  parentId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from(table)
    .select("position")
    .eq(parentField, parentId)
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  checkError(error);

  return data ? data.position + 1 : 0;
}

// ==========================================
// MAIN ROADMAPS API
// ==========================================

export async function roadmapsApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();

  const url = new URL(path, window.location.origin);

  const route = url.pathname.replace(/\/+$/, "");
  const parts = route.split("/");

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new ApiError("Please log in to continue.", 401);
  }

  const userId = user.id;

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
    url.searchParams.get("date") || body.localDate || localDate(),
  );

  // ========================================
  // GET TEMPLATES
  // ========================================

  if (method === "GET" && route === "/api/roadmaps/templates") {
    return {
      templates: ROADMAP_TEMPLATES,
    } as T;
  }

  // ========================================
  // GET ALL ROADMAPS
  // ========================================

  if (method === "GET" && route === "/api/roadmaps") {
    return (await loadRoadmaps(userId, today)) as T;
  }

  // ========================================
  // CREATE CUSTOM ROADMAP
  // ========================================

  if (method === "POST" && route === "/api/roadmaps") {
    return (await createRoadmap(userId, body)) as T;
  }

  // ========================================
  // CREATE FROM TEMPLATE
  // ========================================

  if (method === "POST" && route === "/api/roadmaps/from-template") {
    const template = ROADMAP_TEMPLATES.find(
      (item) => item.key === body.templateKey,
    );

    if (!template) {
      throw new ApiError("Template not found.", 404);
    }

    return (await createRoadmap(
      userId,
      {
        title: template.title,
        category: template.category,
        description: template.description,
      },
      template.topics,
    )) as T;
  }

  // ========================================
  // IMPORT ROADMAP
  // ========================================

  if (method === "POST" && route === "/api/roadmaps/import") {
    const topics = parseImportedRoadmap(body.rawText);

    return (await createRoadmap(
      userId,
      {
        title: body.title || "Imported Learning Roadmap",
        category: body.category || "Custom",
        description: "Imported learning roadmap.",
      },
      topics,
    )) as T;
  }

  // ========================================
  // ADD TOPIC
  // ========================================

  if (method === "POST" && /^\/api\/roadmaps\/[^/]+\/topics$/.test(route)) {
    const roadmapId = parts[3];

    await getOwnedRow("roadmaps", roadmapId, userId);

    const position = await nextPosition(
      "roadmap_topics",
      "roadmap_id",
      roadmapId,
      userId,
    );

    const { error } = await supabase.from("roadmap_topics").insert({
      ...buildTopicPayload(body),
      title: requiredTitle(body.title),
      roadmap_id: roadmapId,
      user_id: userId,
      position,
      status: "pending",
      completed_at: null,
    });

    checkError(error);

    return (await refreshRoadmap(roadmapId, userId)) as T;
  }

  // ========================================
  // EDIT, COMPLETE OR DELETE TOPIC
  // ========================================

  if (/^\/api\/roadmaps\/topics\/[^/]+$/.test(route)) {
    const topicId = parts[4];

    const topic = await getOwnedRow("roadmap_topics", topicId, userId);

    const roadmapId = topic.roadmap_id;

    if (method === "PUT" || method === "PATCH") {
      if ("is_completed" in body && (await loadRows("roadmap_subtasks", userId, "topic_id", topicId)).length) throw new ApiError("Complete the subtopics instead.", 400);
      const payload = buildTopicPayload(body);

      // Preserve the original completion date
      // if the topic is already completed.

      if (body.is_completed === true && topic.status === "completed") {
        delete payload.completed_at;
      }

      const { error } = await supabase
        .from("roadmap_topics")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", topicId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return (await refreshRoadmap(roadmapId, userId)) as T;
    }

    if (method === "DELETE") {
      const { error } = await supabase
        .from("roadmap_topics")
        .delete()
        .eq("id", topicId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return (await refreshRoadmap(roadmapId, userId)) as T;
    }
  }

  // ========================================
  // ADD SUBTASK
  // ========================================

  if (
    method === "POST" &&
    /^\/api\/roadmaps\/topics\/[^/]+\/subtasks$/.test(route)
  ) {
    const topicId = parts[4];

    const topic = await getOwnedRow("roadmap_topics", topicId, userId);

    const position = await nextPosition(
      "roadmap_subtasks",
      "topic_id",
      topicId,
      userId,
    );

    const { error } = await supabase.from("roadmap_subtasks").insert({
      topic_id: topicId,
      user_id: userId,
      title: requiredTitle(body.title),
      position,
      is_completed: false,
    });

    checkError(error);

    return (await refreshRoadmap(topic.roadmap_id, userId)) as T;
  }

  // ========================================
  // COMPLETE, UNDO OR DELETE SUBTASK
  // ========================================

  if (/^\/api\/roadmaps\/subtasks\/[^/]+$/.test(route)) {
    const subtaskId = parts[4];

    const subtask = await getOwnedRow("roadmap_subtasks", subtaskId, userId);

    const topic = await getOwnedRow("roadmap_topics", subtask.topic_id, userId);

    if (method === "PUT" || method === "PATCH") {
      if (!("title" in body) && typeof body.is_completed !== "boolean") {
        throw new ApiError("Invalid completion status.", 400);
      }

      const { error } = await supabase
        .from("roadmap_subtasks")
        .update({
          ...("title" in body ? {title: requiredTitle(body.title)} : {}),
          ...(typeof body.is_completed === "boolean" ? {is_completed: body.is_completed, completed_at: body.is_completed ? subtask.completed_at || new Date().toISOString() : null} : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", subtaskId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return (await refreshRoadmap(topic.roadmap_id, userId)) as T;
    }

    if (method === "DELETE") {
      const { error } = await supabase
        .from("roadmap_subtasks")
        .delete()
        .eq("id", subtaskId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return (await refreshRoadmap(topic.roadmap_id, userId)) as T;
    }
  }
  // ========================================
  // EDIT OR DELETE ROADMAP
  // ========================================

  if (/^\/api\/roadmaps\/[^/]+$/.test(route)) {
    const roadmapId = parts[3];

    await getOwnedRow("roadmaps", roadmapId, userId);

    if (method === "PUT" || method === "PATCH") {
      const { error } = await supabase
        .from("roadmaps")
        .update({
          ...buildRoadmapPayload(body),
          updated_at: new Date().toISOString(),
        })
        .eq("id", roadmapId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return {
        roadmap: await loadOneRoadmap(roadmapId, userId),
      } as T;
    }

    if (method === "DELETE") {
      const { error } = await supabase
        .from("roadmaps")
        .delete()
        .eq("id", roadmapId)
        .eq("user_id", userId)
        .select("id")
        .single();

      checkError(error);

      return {
        success: true,
      } as T;
    }
  }

  throw new ApiError("Unsupported roadmap operation.", 405);
}

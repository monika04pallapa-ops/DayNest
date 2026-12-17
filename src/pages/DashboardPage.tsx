import AnimatedPercent from "../components/AnimatedPercent";
import React, { useCallback, useEffect, useState } from "react";
import DayNestMascot from "../components/DayNestMascot";
import AnimatedQuotePopup from "../components/AnimatedQuotePopup";
import { Link } from "react-router-dom";
import {
  Plus,
  FilePlus2,
  Bot,
  Sparkles,
  CheckCircle2,
  Circle,
  Calendar as CalendarIcon,
  Bell,
  Map as MapIcon,
  Repeat,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  Quote,
  Flame,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiRequest } from "../lib/api";
import {
  formatReadableDate,
  formatTime12h,
  getGreeting,
  getLocalDateStr,
} from "../lib/dateUtils";
import { getQuoteOfTheDay } from "../lib/quotes";
import { QuickNoteModal, QuickTaskModal } from "../components/QuickModals";
import type { DashboardSummary } from "../types";

const WIDGET_LABELS: Record<string, string> = {
  stats: "Productivity Overview & 7-Day Chart",
  tasks: "High-Priority Tasks",
  habits: "Today's Habit Tracker",
  calendar: "Upcoming Calendar Events",
  roadmaps: "Learning Roadmap Progress",
  reminders: "Upcoming Reminders",
  shortcuts: "AI Companion Shortcuts",
  quote: "Motivational Quote of the Day",
};

const DEFAULT_WIDGET_ORDER = [
  "stats",
  "tasks",
  "habits",
  "calendar",
  "roadmaps",
  "reminders",
  "shortcuts",
  "quote",
];

export function DashboardPage() {
  const { user, preferences, updatePreferences } = useAuth();
  const { showToast } = useToast();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickTaskOpen, setQuickTaskOpen] = useState(false);
  const [quickNoteOpen, setQuickNoteOpen] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);

  const closeQuote = useCallback(() => {
    setQuoteOpen(false);
  }, []);

  const todayStr = getLocalDateStr();
  const todayReadable = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const loadSummary = useCallback(async () => {
    try {
      const data = await apiRequest<DashboardSummary>(
        `/api/dashboard/summary?date=${encodeURIComponent(todayStr)}`,
      );
      setSummary(data);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load dashboard",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [todayStr, showToast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const toggleTask = async (taskId: string, current: boolean) => {
    try {
      await apiRequest(`/api/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify({ is_completed: !current }),
      });
      loadSummary();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update task",
        "error",
      );
    }
  };

  const toggleHabit = async (habitId: string) => {
    try {
      await apiRequest(`/api/habits/${habitId}/toggle`, {
        method: "POST",
        body: JSON.stringify({ date: todayStr, today: todayStr }),
      });
      loadSummary();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update habit",
        "error",
      );
    }
  };

  const widgetOrder =
    preferences.dashboard_layout?.length > 0
      ? preferences.dashboard_layout
      : DEFAULT_WIDGET_ORDER;

  const moveWidget = async (id: string, dir: -1 | 1) => {
    const idx = widgetOrder.indexOf(id);
    if (idx < 0) return;
    const target = idx + dir;
    if (target < 0 || target >= widgetOrder.length) return;
    const next = [...widgetOrder];
    [next[idx], next[target]] = [next[target], next[idx]];
    await updatePreferences({ dashboard_layout: next });
  };

  const quote = getQuoteOfTheDay();

  const renderWidget = (id: string) => {
    if (!summary) return null;

    const maxActivity = Math.max(
      1,
      ...summary.weeklyActivity.map(
        (d) => d.tasksCompleted + d.habitsCompleted + d.learningPoints,
      ),
    );

    switch (id) {
      case "stats":
        if (!preferences.daily_summary_enabled) return null;
        return (
          <div key={id} className="dn-card p-6 col-span-1 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <TrendingUp
                    className="w-5 h-5"
                    style={{ color: "var(--accent)" }}
                  />
                  Daily Productivity Overview
                </h2>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Calculated from your real tasks, daily habits, and learning
                  activity
                </p>
              </div>
              <div className="text-right">
                <span
                  className="text-3xl font-extrabold"
                  style={{ color: "var(--accent)" }}
                >
                  <AnimatedPercent value={summary.productivityPercent} />
                </span>
                <p
                  className="text-[11px] font-medium"
                  style={{ color: "var(--text-muted)" }}
                >
                  Today&apos;s Progress
                </p>
              </div>
            </div>

            <div
              className="w-full h-2.5 rounded-full overflow-hidden mb-6"
              style={{ backgroundColor: "var(--bg-muted)" }}
            >
              <div
                className="dn-progress-fill dn-progress-animated"
                style={{
                  width: `${summary.productivityPercent}%`,
                  backgroundColor: "var(--accent)",
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              <div
                className="p-3.5 rounded-xl"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Completed Tasks
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {summary.tasks.completed}
                </div>
              </div>
              <div
                className="p-3.5 rounded-xl"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Pending Tasks
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {summary.tasks.pending}
                </div>
              </div>
              <div
                className="p-3.5 rounded-xl"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Habits Today
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {summary.habits.doneToday}/{summary.habits.totalToday}
                </div>
              </div>
              <div
                className="p-3.5 rounded-xl"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <div
                  className="text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Roadmap Progress
                </div>
                <div className="text-2xl font-extrabold mt-1">
                  {summary.roadmaps.overallProgress}%
                </div>
              </div>
            </div>

            {/* 7-day real activity bar chart */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span
                  className="font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Last 7 Days Activity (Tasks + Habits + Learning)
                </span>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end h-28 pt-3">
                {summary.weeklyActivity.map((day) => {
                  const total =
                    day.tasksCompleted +
                    day.habitsCompleted +
                    day.learningPoints;
                  const heightPct =
                    total === 0
                      ? 6
                      : Math.max(14, Math.round((total / maxActivity) * 100));
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1.5 h-full justify-end"
                    >
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {total}
                      </span>
                      <div
                        className="w-full max-w-8 rounded-t-lg transition-all duration-300"
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            total > 0 ? "var(--accent)" : "var(--bg-muted)",
                          opacity: total > 0 ? 0.88 : 0.7,
                        }}
                        title={`${day.date}: ${day.tasksCompleted} tasks, ${day.habitsCompleted} habits, ${day.learningPoints} learning`}
                      />
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case "tasks":
        return (
          <div key={id} className="dn-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">High-Priority Tasks</h2>
              <Link
                to="/todos"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                View all
              </Link>
            </div>
            {summary.tasks.highPriorityPending.length === 0 ? (
              <p
                className="text-sm py-6 text-center"
                style={{ color: "var(--text-muted)" }}
              >
                No pending high-priority tasks right now.
              </p>
            ) : (
              <div className="space-y-2.5 flex-1">
                {summary.tasks.highPriorityPending.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl border"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <button
                      onClick={() => toggleTask(t.id, t.is_completed)}
                      className="mt-0.5 text-rose-500 hover:scale-110 transition-transform"
                      title="Mark completed"
                    >
                      <Circle className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">
                        {t.title}
                      </div>
                      <div
                        className="text-[11px] flex items-center gap-2 mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/12 text-rose-500 font-semibold">
                          High
                        </span>
                        {t.due_date && (
                          <span>Due {formatReadableDate(t.due_date)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "habits":
        return (
          <div key={id} className="dn-card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Repeat
                  className="w-4 h-4"
                  style={{ color: "var(--accent)" }}
                />
                Today&apos;s Habits
              </h2>
              <Link
                to="/habits"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Manage
              </Link>
            </div>
            {summary.habits.todaysHabits.length === 0 ? (
              <p
                className="text-sm py-6 text-center"
                style={{ color: "var(--text-muted)" }}
              >
                No habits scheduled for today.
              </p>
            ) : (
              <div className="space-y-2 flex-1">
                {summary.habits.todaysHabits.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => toggleHabit(h.id)}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-colors"
                    style={{
                      borderColor: h.completedToday
                        ? "var(--accent)"
                        : "var(--border-subtle)",
                      backgroundColor: h.completedToday
                        ? "var(--accent-soft)"
                        : "transparent",
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {h.completedToday ? (
                        <CheckCircle2
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--accent)" }}
                        />
                      ) : (
                        <Circle
                          className="w-4 h-4 shrink-0"
                          style={{ color: "var(--text-muted)" }}
                        />
                      )}
                      <span
                        className={`text-sm font-medium truncate ${
                          h.completedToday ? "line-through opacity-75" : ""
                        }`}
                      >
                        {h.title}
                      </span>
                    </div>
                    {h.reminder_time && (
                      <span
                        className="text-[11px] shrink-0"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {formatTime12h(h.reminder_time)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case "calendar":
        return (
          <div key={id} className="dn-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold flex items-center gap-2">
                <CalendarIcon
                  className="w-4 h-4"
                  style={{ color: "var(--accent)" }}
                />
                Upcoming Events
              </h2>
              <Link
                to="/calendar"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Calendar
              </Link>
            </div>
            {summary.upcomingEvents.length === 0 ? (
              <p
                className="text-sm py-6 text-center"
                style={{ color: "var(--text-muted)" }}
              >
                No upcoming calendar events.
              </p>
            ) : (
              <div className="space-y-2.5">
                {summary.upcomingEvents.slice(0, 4).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {ev.title}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {formatReadableDate(ev.event_date)}
                        {ev.start_time
                          ? ` · ${formatTime12h(ev.start_time)}`
                          : ""}
                      </div>
                    </div>
                    <span
                      className="text-[11px] px-2 py-0.5 rounded-full font-medium shrink-0"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent)",
                      }}
                    >
                      {ev.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "roadmaps":
        return (
          <div key={id} className="dn-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold flex items-center gap-2">
                <MapIcon
                  className="w-4 h-4"
                  style={{ color: "var(--accent)" }}
                />
                Learning Roadmaps
              </h2>
              <Link
                to="/roadmaps"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Open tracker
              </Link>
            </div>
            {summary.roadmaps.items.length === 0 ? (
              <div className="text-center py-5">
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  No roadmaps started yet.
                </p>
                <Link
                  to="/roadmaps"
                  className="inline-block mt-2 text-xs font-semibold hover:underline"
                  style={{ color: "var(--accent)" }}
                >
                  Explore Python, AI, ML & DSA templates →
                </Link>
              </div>
            ) : (
              <div className="space-y-3.5">
                {summary.roadmaps.items.slice(0, 4).map((rm) => (
                  <div key={rm.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold truncate">{rm.title}</span>
                      <span
                        className="font-bold"
                        style={{ color: "var(--accent)" }}
                      >
                        <AnimatedPercent value={rm.progressPercent} />
                      </span>
                    </div>
                    <div
                      className="h-2 rounded-full overflow-hidden"
                      style={{ backgroundColor: "var(--bg-muted)" }}
                    >
                      <div
                        className="dn-progress-fill dn-progress-animated"
                        style={{
                          width: `${rm.progressPercent}%`,
                          backgroundColor: "var(--accent)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "reminders":
        return (
          <div key={id} className="dn-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Bell className="w-4 h-4" style={{ color: "var(--accent)" }} />
                Upcoming Reminders
              </h2>
              <Link
                to="/reminders"
                className="text-xs font-semibold hover:underline"
                style={{ color: "var(--accent)" }}
              >
                All reminders
              </Link>
            </div>
            {summary.upcomingReminders.length === 0 ? (
              <p
                className="text-sm py-6 text-center"
                style={{ color: "var(--text-muted)" }}
              >
                No upcoming reminders set.
              </p>
            ) : (
              <div className="space-y-2.5">
                {summary.upcomingReminders.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        {r.title}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {formatReadableDate(r.remind_date)} at{" "}
                        {formatTime12h(r.remind_time)}
                      </div>
                    </div>
                    <span
                      className="text-[11px] capitalize px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: "var(--bg-muted)" }}
                    >
                      {r.recurrence.replace("_", " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "shortcuts":
        return (
          <div key={id} className="dn-card p-5">
            <h2 className="text-base font-bold mb-3">AI Companions</h2>
            <div className="space-y-2.5">
              <Link
                to="/assistant"
                className="flex items-center gap-3 p-3 rounded-xl border hover:opacity-95 transition-all"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--accent-soft)",
                }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-fg)",
                  }}
                >
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold">Daynest AI Assistant</div>
                  <div
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Coding help, study plans & daily scheduling
                  </div>
                </div>
              </Link>

              <Link
                to="/motivation"
                className="flex items-center gap-3 p-3 rounded-xl border hover:opacity-95 transition-all"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-muted)",
                }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-fg)",
                  }}
                >
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold">Motivation Companion</div>
                  <div
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Encouragement, confidence & momentum
                  </div>
                </div>
              </Link>
            </div>
          </div>
        );

      case "quote":
        return (
          <div
            key={id}
            className="dn-card p-5 flex flex-col justify-between"
            style={{ background: "var(--gradient-hero)" }}
          >
            <div
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              <Quote className="w-4 h-4" />
              <span>Quote of the Day</span>

              <button
                type="button"
                className="ml-auto normal-case text-xs font-semibold underline"
                onClick={() => setQuoteOpen(true)}
              >
                Open ✨
              </button>
            </div>
            <p className="text-base font-semibold leading-relaxed my-4">
              &ldquo;{quote.quote}&rdquo;
            </p>
            <div
              className="flex items-center justify-between text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>— {quote.author}</span>
              <span
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color: "var(--accent)" }}
              >
                <Flame className="w-3.5 h-3.5" />
                Keep growing
              </span>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Greeting Header */}
      <div
        className="dn-card p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="flex items-center gap-3 min-w-0 dn-visual-enter">
          <DayNestMascot kind="cat" />

          <div className="min-w-0">
            <p
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              {todayReadable}
            </p>

            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              {getGreeting(user?.full_name || "Friend")}
            </h1>

            <p
              className="text-sm mt-1"
              style={{ color: "var(--text-secondary)" }}
            >
              Ready to make today productive, {user?.full_name?.split(" ")[0]}?
              Your days. Your space. Your growth.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setQuickTaskOpen(true)}
            className="dn-btn-primary px-4 py-2.5 text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Quick Task</span>
          </button>
          <button
            onClick={() => setQuickNoteOpen(true)}
            className="dn-btn-secondary px-4 py-2.5 text-sm inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Quick Note</span>
          </button>
          <button
            onClick={() => setCustomizing((c) => !c)}
            className="dn-btn-secondary px-3.5 py-2.5 text-sm inline-flex items-center gap-1.5"
            title="Rearrange dashboard widgets"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">
              {customizing ? "Done" : "Customize"}
            </span>
          </button>
        </div>
      </div>

      {/* Widget Rearrange Panel */}
      {customizing && (
        <div className="dn-card p-5 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold">Rearrange Dashboard Widgets</h3>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Your layout preference is automatically saved to your account.
              </p>
            </div>
            <button
              onClick={() =>
                updatePreferences({ dashboard_layout: DEFAULT_WIDGET_ORDER })
              }
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              Reset default order
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {widgetOrder.map((id, idx) => (
              <div
                key={id}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-muted)",
                }}
              >
                <span className="truncate">{WIDGET_LABELS[id] || id}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => moveWidget(id, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded hover:opacity-80 disabled:opacity-30"
                    title="Move earlier"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveWidget(id, 1)}
                    disabled={idx === widgetOrder.length - 1}
                    className="p-1 rounded hover:opacity-80 disabled:opacity-30"
                    title="Move later"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="dn-card p-6 h-44 animate-pulse opacity-60"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {widgetOrder.map((id) => renderWidget(id))}
        </div>
      )}
      {quoteOpen && (
        <AnimatedQuotePopup
          quote={quote.quote}
          author={quote.author}
          onClose={closeQuote}
        />
      )}
      <QuickTaskModal
        open={quickTaskOpen}
        onClose={() => setQuickTaskOpen(false)}
        onCreated={loadSummary}
      />
      <QuickNoteModal
        open={quickNoteOpen}
        onClose={() => setQuickNoteOpen(false)}
        onCreated={loadSummary}
      />
    </div>
  );
}

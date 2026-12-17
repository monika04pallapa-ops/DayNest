import React, { useEffect, useState } from "react";
import { Sparkles, Quote, Heart, Award, Flame, RefreshCw } from "lucide-react";
import { ChatWorkspace } from "../components/ChatWorkspace";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { getLocalDateStr } from "../lib/dateUtils";
import { getAffirmationOfTheDay, getQuoteOfTheDay } from "../lib/quotes";
import type { DashboardSummary } from "../types";

export function MotivationPage() {
  const { user, preferences } = useAuth();
  const firstName = user?.full_name?.split(" ")[0] || "Friend";

  const [quoteOffset, setQuoteOffset] = useState(0);
  const [affOffset, setAffOffset] = useState(0);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    const today = getLocalDateStr();

    apiRequest<DashboardSummary>(
      `/api/dashboard/summary?date=${encodeURIComponent(today)}`,
    )
      .then(setSummary)
      .catch(() => {});
  }, []);

  const quote = getQuoteOfTheDay(quoteOffset);
  const affirmation = getAffirmationOfTheDay(affOffset);

  const celebrationMessage = (() => {
    if (!summary) {
      return `Every step forward counts, ${firstName}.`;
    }

    const { tasksDone, habitsDone, learningTopicsDone } =
      summary.weeklyHighlights;

    if (tasksDone + habitsDone + learningTopicsDone === 0) {
      return `Today is a fresh page, ${firstName}. Completing even one small task or habit builds momentum!`;
    }

    return `Amazing consistency this week, ${firstName}! You completed ${tasksDone} tasks, checked in ${habitsDone} times on habits, and mastered ${learningTopicsDone} learning topics.`;
  })();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <Sparkles className="w-7 h-7" style={{ color: "var(--accent)" }} />
          <span>Motivation Corner</span>
        </h1>

        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          Your personal space for encouragement, positive affirmations,
          celebrating wins, and overcoming procrastination.
        </p>
      </div>

      {/* Quote + Affirmation + Weekly Celebrations */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          preferences.daily_summary_enabled
            ? "md:grid-cols-3"
            : "md:grid-cols-2"
        }`}
      >
        {/* Daily Quote */}
        <div
          className="dn-card p-5 flex flex-col justify-between"
          style={{ background: "var(--gradient-hero)" }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
              style={{ color: "var(--accent)" }}
            >
              <Quote className="w-4 h-4" />
              Daily Quote
            </span>

            <button
              onClick={() => setQuoteOffset((o) => o + 1)}
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
              title="Next quote"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-sm sm:text-base font-semibold leading-relaxed my-3">
            &ldquo;{quote.quote}&rdquo;
          </p>

          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            — {quote.author}
          </span>
        </div>

        {/* Daily Affirmation */}
        <div className="dn-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
              style={{ color: "var(--accent)" }}
            >
              <Heart className="w-4 h-4" />
              Daily Affirmation
            </span>

            <button
              onClick={() => setAffOffset((o) => o + 1)}
              className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
              title="Next affirmation"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-sm sm:text-base font-bold leading-relaxed my-3">
            &ldquo;{affirmation}&rdquo;
          </p>

          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            Repeat gently to yourself today, {firstName}.
          </span>
        </div>

        {/* Weekly Achievement Highlights */}
        {preferences.daily_summary_enabled && (
          <div className="dn-card p-5 flex flex-col justify-between">
            <div
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              <Award className="w-4 h-4" />
              Weekly Achievement Highlights
            </div>

            <p
              className="text-xs sm:text-sm leading-relaxed my-3"
              style={{ color: "var(--text-secondary)" }}
            >
              {celebrationMessage}
            </p>

            <div className="flex items-center gap-3 text-xs font-bold">
              <span
                className="px-2.5 py-1 rounded-full inline-flex items-center gap-1"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                <Flame className="w-3.5 h-3.5" />
                {summary?.weeklyHighlights.tasksDone ?? 0} Tasks
              </span>

              <span
                className="px-2.5 py-1 rounded-full"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                {summary?.weeklyHighlights.habitsDone ?? 0} Habits
              </span>

              <span
                className="px-2.5 py-1 rounded-full"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                {summary?.weeklyHighlights.learningTopicsDone ?? 0} Topics
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Motivation Companion Chatbot */}
      <div>
        <h2 className="text-lg font-extrabold mb-3">Motivation Companion</h2>

        <ChatWorkspace
          assistantType="motivation"
          title="Motivation Companion"
          subtitle="Warm encouragement, anti-procrastination support, and celebrating your progress."
          starterPrompts={[
            "I'm feeling demotivated today and struggling to start studying",
            "Help me overcome procrastination with a tiny 5-minute step",
            "Celebrate my completed tasks and habits with me!",
            "I missed my daily goals yesterday—help me restart kindly",
          ]}
        />
      </div>
    </div>
  );
}

import AnimatedPercent from "../components/AnimatedPercent";
import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Map as MapIcon,
  CheckCircle2,
  Circle,
  Trash2,
  Flame,
  Upload,
  BookOpen,
  ChevronDown,
  ChevronUp,
  X,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useToast } from "../context/ToastContext";
import { formatReadableDate, getLocalDateStr } from "../lib/dateUtils";
import { ConfirmModal } from "../components/ConfirmModal";
import { EmptyState } from "../components/EmptyState";
import type { Roadmap, RoadmapTemplate, RoadmapTopic } from "../types";

export function RoadmapsPage() {
  const { showToast } = useToast();
  const todayStr = getLocalDateStr();

  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [templates, setTemplates] = useState<RoadmapTemplate[]>([]);
  const [learningStreak, setLearningStreak] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>(
    {},
  );
  const [newSubtaskText, setNewSubtaskText] = useState<Record<string, string>>(
    {},
  );

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<RoadmapTopic | null>(null);
  const [deleteRoadmapTarget, setDeleteRoadmapTarget] =
    useState<Roadmap | null>(null);

  // Forms
  const [rmTitle, setRmTitle] = useState("");
  const [rmCategory, setRmCategory] = useState("Custom");
  const [rmDesc, setRmDesc] = useState("");
  const [rmTargetDate, setRmTargetDate] = useState("");

  const [importTitle, setImportTitle] = useState("");
  const [importCategory, setImportCategory] = useState("Custom");
  const [importRawText, setImportRawText] = useState("");

  const [topicTitle, setTopicTitle] = useState("");
  const [topicDesc, setTopicDesc] = useState("");
  const [topicNotes, setTopicNotes] = useState("");
  const [topicTargetDate, setTopicTargetDate] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [rmData, tplData] = await Promise.all([
        apiRequest<{ roadmaps: Roadmap[]; learningStreak: number }>(
          `/api/roadmaps?date=${encodeURIComponent(todayStr)}`,
        ),
        apiRequest<{ templates: RoadmapTemplate[] }>("/api/roadmaps/templates"),
      ]);
      setRoadmaps(rmData.roadmaps);
      setLearningStreak(rmData.learningStreak);
      setTemplates(tplData.templates);
      setSelectedId((prev) =>
        prev && rmData.roadmaps.some((r) => r.id === prev)
          ? prev
          : rmData.roadmaps[0]?.id || null,
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load roadmaps",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [todayStr, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeRoadmap = roadmaps.find((r) => r.id === selectedId) || null;

  const replaceRoadmap = (updated: Roadmap) => {
    setRoadmaps((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rmTitle.trim()) return;
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>("/api/roadmaps", {
        method: "POST",
        body: JSON.stringify({
          title: rmTitle.trim(),
          category: rmCategory.trim() || "Custom",
          description: rmDesc.trim(),
          target_date: rmTargetDate || null,
        }),
      });
      setRoadmaps((prev) => [res.roadmap, ...prev]);
      setSelectedId(res.roadmap.id);
      setCreateOpen(false);
      setRmTitle("");
      setRmDesc("");
      setRmTargetDate("");
      showToast("Custom roadmap created!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create roadmap",
        "error",
      );
    }
  };

  const handleAddTemplate = async (templateKey: string) => {
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        "/api/roadmaps/from-template",
        {
          method: "POST",
          body: JSON.stringify({ templateKey }),
        },
      );
      setRoadmaps((prev) => [res.roadmap, ...prev]);
      setSelectedId(res.roadmap.id);
      setTemplatesOpen(false);
      showToast(`${res.roadmap.title} added to your roadmaps!`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add template",
        "error",
      );
    }
  };

  const handleImportRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importRawText.trim()) return;
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        "/api/roadmaps/import",
        {
          method: "POST",
          body: JSON.stringify({
            title: importTitle.trim() || "Imported Learning Roadmap",
            category: importCategory.trim() || "Custom",
            rawText: importRawText,
          }),
        },
      );
      setRoadmaps((prev) => [res.roadmap, ...prev]);
      setSelectedId(res.roadmap.id);
      setImportOpen(false);
      setImportTitle("");
      setImportRawText("");
      showToast(
        "Roadmap imported and organized into topics & daily steps!",
        "success",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to import roadmap",
        "error",
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!importTitle) {
      setImportTitle(file.name.replace(/\.(md|txt)$/i, ""));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportRawText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const openTopicModal = (topic: RoadmapTopic | null) => {
    setEditingTopic(topic);
    setTopicTitle(topic?.title || "");
    setTopicDesc(topic?.description || "");
    setTopicNotes(topic?.learning_notes || "");
    setTopicTargetDate(topic?.target_date || "");
    setTopicModalOpen(true);
  };

  const handleSaveTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap || !topicTitle.trim()) return;
    try {
      if (editingTopic) {
        const res = await apiRequest<{ roadmap: Roadmap }>(
          `/api/roadmaps/topics/${editingTopic.id}`,
          {
            method: "PUT",
            body: JSON.stringify({
              title: topicTitle.trim(),
              description: topicDesc.trim(),
              learning_notes: topicNotes,
              target_date: topicTargetDate || null,
            }),
          },
        );
        replaceRoadmap(res.roadmap);
        showToast("Topic updated.", "success");
      } else {
        const res = await apiRequest<{ roadmap: Roadmap }>(
          `/api/roadmaps/${activeRoadmap.id}/topics`,
          {
            method: "POST",
            body: JSON.stringify({
              title: topicTitle.trim(),
              description: topicDesc.trim(),
              learning_notes: topicNotes,
              target_date: topicTargetDate || null,
            }),
          },
        );
        replaceRoadmap(res.roadmap);
        showToast("Topic added!", "success");
      }
      setTopicModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save topic",
        "error",
      );
    }
  };

  const toggleTopic = async (topic: RoadmapTopic) => {
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        `/api/roadmaps/topics/${topic.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            is_completed: !topic.is_completed,
            localDate: todayStr,
          }),
        },
      );
      replaceRoadmap(res.roadmap);
      loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update topic",
        "error",
      );
    }
  };

  const deleteTopic = async (topicId: string) => {
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        `/api/roadmaps/topics/${topicId}`,
        {
          method: "DELETE",
        },
      );
      replaceRoadmap(res.roadmap);
      showToast("Topic removed.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to remove topic",
        "error",
      );
    }
  };

  const addSubtask = async (topicId: string) => {
    const text = (newSubtaskText[topicId] || "").trim();
    if (!text) return;
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        `/api/roadmaps/topics/${topicId}/subtasks`,
        {
          method: "POST",
          body: JSON.stringify({ title: text }),
        },
      );
      replaceRoadmap(res.roadmap);
      setNewSubtaskText((prev) => ({ ...prev, [topicId]: "" }));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add daily step",
        "error",
      );
    }
  };

  const toggleSubtask = async (subId: string, current: boolean) => {
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        `/api/roadmaps/subtasks/${subId}`,
        {
          method: "PUT",
          body: JSON.stringify({ is_completed: !current, localDate: todayStr }),
        },
      );
      replaceRoadmap(res.roadmap);
      loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update step",
        "error",
      );
    }
  };

  const deleteSubtask = async (subId: string) => {
    try {
      const res = await apiRequest<{ roadmap: Roadmap }>(
        `/api/roadmaps/subtasks/${subId}`,
        {
          method: "DELETE",
        },
      );
      replaceRoadmap(res.roadmap);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete step",
        "error",
      );
    }
  };

  const handleDeleteRoadmap = async () => {
    if (!deleteRoadmapTarget) return;
    try {
      await apiRequest(`/api/roadmaps/${deleteRoadmapTarget.id}`, {
        method: "DELETE",
      });
      const remaining = roadmaps.filter((r) => r.id !== deleteRoadmapTarget.id);
      setRoadmaps(remaining);
      setSelectedId(remaining[0]?.id || null);
      setDeleteRoadmapTarget(null);
      showToast("Roadmap deleted.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete roadmap",
        "error",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-3">
            <span>Learning Roadmap Tracker</span>
            <span
              className="text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              <Flame className="w-3.5 h-3.5" />
              {learningStreak} day streak
            </span>
          </h1>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--text-secondary)" }}
          >
            Track Python, C, HTML/CSS, JavaScript, AI/ML/DL, DSA, or build &
            import your own flexible study paths.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTemplatesOpen(true)}
            className="dn-btn-primary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>Sample Templates</span>
          </button>
          <button
            onClick={() => setImportOpen(true)}
            className="dn-btn-secondary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            <span>Paste / Upload</span>
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="dn-btn-secondary px-3.5 py-2 text-xs sm:text-sm inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Custom Roadmap</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="dn-card h-72 animate-pulse opacity-60" />
      ) : roadmaps.length === 0 ? (
        <EmptyState
          mascot="reading"
          icon={<MapIcon className="w-6 h-6" />}
          title="No learning roadmaps yet"
          description="Pick a curated template (Python, C, JavaScript, AI, ML, Deep Learning, DSA), import an outline, or start a custom roadmap."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => setTemplatesOpen(true)}
                className="dn-btn-primary px-4 py-2 text-sm"
              >
                Browse Sample Roadmaps
              </button>
              <button
                onClick={() => setCreateOpen(true)}
                className="dn-btn-secondary px-4 py-2 text-sm"
              >
                Create Custom
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left roadmap selector */}
          <div className="lg:col-span-4 space-y-2.5">
            {roadmaps.map((rm) => {
              const active = rm.id === selectedId;
              return (
                <button
                  key={rm.id}
                  onClick={() => setSelectedId(rm.id)}
                  className="w-full text-left dn-card p-4 transition-all"
                  style={
                    active
                      ? {
                          borderColor: "var(--accent)",
                          backgroundColor: "var(--accent-soft)",
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: "var(--accent)" }}
                      >
                        {rm.category}
                      </span>
                      <h3 className="text-sm font-bold mt-0.5">{rm.title}</h3>
                    </div>
                    <span
                      className="text-xs font-extrabold"
                      style={{ color: "var(--accent)" }}
                    >
                      <AnimatedPercent value={rm.progressPercent} />
                    </span>
                  </div>
                  <div
                    className="mt-3 h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-muted)" }}
                  >
                    <div
                      className="h-full rounded-full dn-progress-animated"
                      style={{
                        width: `${rm.progressPercent}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                  <div
                    className="mt-2 text-[11px] flex justify-between"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <span>
                      {rm.completedTopics} completed ·{" "}
                      {rm.totalTopics - rm.completedTopics} remaining
                    </span>
                    {rm.target_date && (
                      <span>Target {formatReadableDate(rm.target_date)}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right active roadmap details */}
          <div className="lg:col-span-8">
            {activeRoadmap && (
              <div className="dn-card p-5 sm:p-6 space-y-5">
                <div
                  className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <span
                      className="text-xs font-bold uppercase tracking-wider"
                      style={{ color: "var(--accent)" }}
                    >
                      {activeRoadmap.category}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
                      {activeRoadmap.title}
                    </h2>
                    {activeRoadmap.description && (
                      <p
                        className="text-sm mt-1"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {activeRoadmap.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="dn-btn-secondary px-3 py-2 text-xs" onClick={async()=>{const title=window.prompt("Roadmap title",activeRoadmap.title); if(!title?.trim())return; const date=window.prompt("Target date (YYYY-MM-DD, blank to clear)",activeRoadmap.target_date||""); if(date===null)return; try {replaceRoadmap((await apiRequest<{roadmap:Roadmap}>(`/api/roadmaps/${activeRoadmap.id}`,{method:"PUT",body:JSON.stringify({title:title.trim(),target_date:date||null})})).roadmap);}catch(e){showToast(String(e),"error");}}}>Edit roadmap</button>
                    <button
                      onClick={() => openTopicModal(null)}
                      className="dn-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add Topic
                    </button>
                    <button
                      onClick={() => setDeleteRoadmapTarget(activeRoadmap)}
                      className="dn-btn-secondary p-2 text-rose-500"
                      title="Delete roadmap"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Overall progress bar */}
                <div
                  className="p-4 rounded-xl"
                  style={{ backgroundColor: "var(--bg-muted)" }}
                >
                  <div className="flex items-center justify-between text-xs font-bold mb-2">
                    <span>
                      Completed {activeRoadmap.completedTopics} of{" "}
                      {activeRoadmap.totalTopics} topics
                    </span>
                    <span style={{ color: "var(--accent)" }}>
                      <AnimatedPercent value={activeRoadmap.progressPercent} />
                    </span>
                  </div>
                  <div
                    className="h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-card)" }}
                  >
                    <div
                      className="h-full rounded-full dn-progress-animated"
                      style={{
                        width: `${activeRoadmap.progressPercent}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                </div>

                {/* Topics list */}
                {activeRoadmap.topics.length === 0 ? (
                  <div
                    className="py-8 text-center text-sm"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No topics added yet. Click &ldquo;Add Topic&rdquo; to break
                    down what you want to learn.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeRoadmap.topics.map((topic, idx) => {
                      const isExpanded = expandedTopics[topic.id] ?? true;
                      const doneSubs = topic.subtasks.filter(
                        (s) => s.is_completed,
                      ).length;
                      return (
                        <div
                          key={topic.id}
                          className="rounded-xl border p-4 transition-all"
                          style={{
                            borderColor: topic.is_completed
                              ? "var(--accent)"
                              : "var(--border-subtle)",
                            backgroundColor: topic.is_completed
                              ? "var(--accent-soft)"
                              : "transparent",
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <button
                                disabled={topic.subtasks.length > 0}
                                title={topic.subtasks.length ? "Complete all subtopics" : "Toggle topic"}
                                onClick={() => toggleTopic(topic)}
                                className="mt-0.5 shrink-0"
                                style={{
                                  color: topic.is_completed
                                    ? "var(--accent)"
                                    : "var(--text-muted)",
                                }}
                              >
                                {topic.is_completed ? (
                                  <CheckCircle2 className="w-5 h-5" />
                                ) : (
                                  <Circle className="w-5 h-5" />
                                )}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className="text-xs font-bold"
                                    style={{ color: "var(--text-muted)" }}
                                  >
                                    #{idx + 1}
                                  </span>
                                  <h3
                                    className={`text-sm sm:text-base font-bold ${
                                      topic.is_completed
                                        ? "line-through opacity-75"
                                        : ""
                                    }`}
                                  >
                                    {topic.title}
                                  </h3>
                                  {topic.subtasks.length > 0 && <span className="text-xs">{topic.subtasks.filter(s=>s.is_completed).length}/{topic.subtasks.length} · {Math.round(100*topic.subtasks.filter(s=>s.is_completed).length/topic.subtasks.length)}% <progress className="w-20" max={topic.subtasks.length} value={topic.subtasks.filter(s=>s.is_completed).length}/></span>}
                                  {topic.target_date && (
                                    <span
                                      className="text-[11px] px-2 py-0.5 rounded-full"
                                      style={{
                                        backgroundColor: "var(--bg-muted)",
                                      }}
                                    >
                                      Target{" "}
                                      {formatReadableDate(topic.target_date)}
                                    </span>
                                  )}
                                </div>
                                {topic.description && (
                                  <p
                                    className="text-xs mt-1"
                                    style={{ color: "var(--text-secondary)" }}
                                  >
                                    {topic.description}
                                  </p>
                                )}
                                {topic.learning_notes && (
                                  <div
                                    className="mt-2 p-2.5 rounded-lg text-xs whitespace-pre-wrap flex items-start gap-2"
                                    style={{
                                      backgroundColor: "var(--bg-muted)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    <BookOpen
                                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                      style={{ color: "var(--accent)" }}
                                    />
                                    <span>{topic.learning_notes}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => openTopicModal(topic)}
                                className="px-2 py-1 text-xs rounded-lg font-medium"
                                style={{ backgroundColor: "var(--bg-muted)" }}
                              >
                                Edit / Notes
                              </button>
                              <button
                                onClick={() => deleteTopic(topic.id)}
                                className="p-1.5 text-rose-500 rounded-lg hover:bg-rose-500/10"
                                title="Delete topic"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() =>
                                  setExpandedTopics((prev) => ({
                                    ...prev,
                                    [topic.id]: !isExpanded,
                                  }))
                                }
                                className="p-1.5 rounded-lg opacity-70 hover:opacity-100"
                                aria-label="Toggle daily tasks"
                              >
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Daily learning tasks / checklist */}
                          {isExpanded && (
                            <div className="mt-3 pl-8 space-y-2">
                              <div
                                className="text-[11px] font-bold uppercase tracking-wider"
                                style={{ color: "var(--text-muted)" }}
                              >
                                Daily Learning Checklist ({doneSubs}/
                                {topic.subtasks.length})
                              </div>
                              {topic.subtasks.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <button
                                    onClick={() =>
                                      toggleSubtask(sub.id, sub.is_completed)
                                    }
                                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                                  >
                                    {sub.is_completed ? (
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
                                      className={
                                        sub.is_completed
                                          ? "line-through opacity-65"
                                          : ""
                                      }
                                    >
                                      {sub.title}
                                    </span>
                                  </button>
                                  <button className="text-xs" onClick={async()=>{const title=window.prompt("Edit subtopic",sub.title); if(!title?.trim())return; try {replaceRoadmap((await apiRequest<{roadmap:Roadmap}>(`/api/roadmaps/subtasks/${sub.id}`,{method:"PUT",body:JSON.stringify({title:title.trim()})})).roadmap);}catch(e){showToast(String(e),"error");}}}>Edit</button>
                                  <button
                                    onClick={() => deleteSubtask(sub.id)}
                                    className="opacity-45 hover:opacity-100 text-rose-500"
                                    title="Remove step"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}

                              <div className="flex items-center gap-2 pt-1">
                                <input
                                  type="text"
                                  value={newSubtaskText[topic.id] || ""}
                                  onChange={(e) =>
                                    setNewSubtaskText((prev) => ({
                                      ...prev,
                                      [topic.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.preventDefault();
                                      addSubtask(topic.id);
                                    }
                                  }}
                                  placeholder="Add a daily learning task..."
                                  className="dn-input flex-1 px-3 py-1.5 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => addSubtask(topic.id)}
                                  className="dn-btn-secondary px-3 py-1.5 text-xs"
                                >
                                  Add
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sample Templates Modal */}
      {templatesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="dn-card max-w-3xl w-full p-6 max-h-[85vh] flex flex-col animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold">Sample Learning Roadmaps</h3>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Add any template to your workspace — customize, reorder, or
                  edit topics freely.
                </p>
              </div>
              <button
                onClick={() => setTemplatesOpen(false)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
              {templates.map((tpl) => (
                <div
                  key={tpl.key}
                  className="p-4 rounded-xl border flex flex-col justify-between gap-3"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-muted)",
                  }}
                >
                  <div>
                    <span
                      className="text-[11px] font-bold uppercase"
                      style={{ color: "var(--accent)" }}
                    >
                      {tpl.category}
                    </span>
                    <h4 className="text-sm font-bold mt-0.5">{tpl.title}</h4>
                    <p
                      className="text-xs mt-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {tpl.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span
                      className="text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {tpl.topics.length} topics included
                    </span>
                    <button
                      onClick={() => handleAddTemplate(tpl.key)}
                      className="dn-btn-primary px-3 py-1.5 text-xs"
                    >
                      Add Roadmap
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Paste / Upload Importer Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form
            onSubmit={handleImportRoadmap}
            className="dn-card max-w-lg w-full p-6 animate-fade-in"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                Import Roadmap from Text or File
              </h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="text-xs font-semibold block mb-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Roadmap Title
                  </label>
                  <input
                    type="text"
                    value={importTitle}
                    onChange={(e) => setImportTitle(e.target.value)}
                    placeholder="e.g., Full-Stack React"
                    className="dn-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    className="text-xs font-semibold block mb-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={importCategory}
                    onChange={(e) => setImportCategory(e.target.value)}
                    className="dn-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Upload .txt or .md file (optional)
                </label>
                <input
                  type="file"
                  accept=".txt,.md"
                  onChange={handleFileUpload}
                  className="text-xs w-full"
                />
              </div>

              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Paste Outline (headings/numbered lines become Topics; indented
                  bullets become Daily Checklists)
                </label>
                <textarea
                  rows={7}
                  required
                  value={importRawText}
                  onChange={(e) => setImportRawText(e.target.value)}
                  placeholder={`# 1. Python Basics\n  - Variables & types\n  - Loops & functions\n# 2. Data Structures\n  - Lists & dictionaries`}
                  className="dn-input w-full px-3.5 py-2 text-xs font-mono"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="dn-btn-secondary px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="dn-btn-primary px-4 py-2 text-sm"
              >
                Convert & Import
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Roadmap Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form
            onSubmit={handleCreateCustom}
            className="dn-card max-w-md w-full p-6 animate-fade-in"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Create Custom Roadmap</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={rmTitle}
                  onChange={(e) => setRmTitle(e.target.value)}
                  placeholder="e.g., System Design & Cloud"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="text-xs font-semibold block mb-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Category
                  </label>
                  <input
                    type="text"
                    value={rmCategory}
                    onChange={(e) => setRmCategory(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    className="text-xs font-semibold block mb-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={rmTargetDate}
                    onChange={(e) => setRmTargetDate(e.target.value)}
                    className="dn-input w-full px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Description
                </label>
                <textarea
                  rows={3}
                  value={rmDesc}
                  onChange={(e) => setRmDesc(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="dn-btn-secondary px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="dn-btn-primary px-4 py-2 text-sm"
              >
                Create Roadmap
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Topic Modal */}
      {topicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <form
            onSubmit={handleSaveTopic}
            className="dn-card max-w-md w-full p-6 animate-fade-in"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editingTopic ? "Edit Topic" : "Add Learning Topic"}
              </h3>
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="p-1 opacity-60 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Topic Title *
                </label>
                <input
                  type="text"
                  required
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="e.g., Neural Networks & Backprop"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Target Date
                </label>
                <input
                  type="date"
                  value={topicTargetDate}
                  onChange={(e) => setTopicTargetDate(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Description
                </label>
                <textarea
                  rows={2}
                  value={topicDesc}
                  onChange={(e) => setTopicDesc(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Learning Notes
                </label>
                <textarea
                  rows={3}
                  value={topicNotes}
                  onChange={(e) => setTopicNotes(e.target.value)}
                  placeholder="Key takeaways, links, formulas..."
                  className="dn-input w-full px-3.5 py-2 text-sm resize-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTopicModalOpen(false)}
                className="dn-btn-secondary px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="dn-btn-primary px-4 py-2 text-sm"
              >
                Save Topic
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteRoadmapTarget)}
        title="Delete Learning Roadmap"
        message={`Delete "${deleteRoadmapTarget?.title}" and all its topics?`}
        onConfirm={handleDeleteRoadmap}
        onCancel={() => setDeleteRoadmapTarget(null)}
      />
    </div>
  );
}

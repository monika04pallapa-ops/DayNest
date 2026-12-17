import React, { useCallback, useEffect, useRef, useState } from "react";

import { Link } from "react-router-dom";

import {
  Send,
  Plus,
  Trash2,
  RotateCcw,
  Bot,
  Sparkles,
  Settings,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ConfirmModal } from "./ConfirmModal";

import type { ChatConversation, ChatMessage } from "../types";

// ==========================================
// TYPES
// ==========================================

interface ChatWorkspaceProps {
  assistantType: "general" | "motivation";
  title: string;
  subtitle: string;
  starterPrompts: string[];
}

interface AiStatus {
  configured: boolean;
  provider: string | null;
  model: string | null;
}

// ==========================================
// ACCOUNT AND ASSISTANT ISOLATION
// ==========================================

export function ChatWorkspace(props: ChatWorkspaceProps) {
  const { user } = useAuth();

  return (
    <ChatWorkspaceInner
      key={(user?.id || "guest") + ":" + props.assistantType}
      {...props}
    />
  );
}

// ==========================================
// SHARED CHAT WORKSPACE
// ==========================================

function ChatWorkspaceInner({
  assistantType,
  title,
  subtitle,
  starterPrompts,
}: ChatWorkspaceProps) {
  const { user, preferences } = useAuth();
  const { showToast } = useToast();

  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);

  const [conversations, setConversations] = useState<ChatConversation[]>([]);

  const [activeConvId, setActiveConvId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [working, setWorking] = useState(false);
  const [loading, setLoading] = useState(true);

  const [messagesLoading, setMessagesLoading] = useState(false);

  const [messagesError, setMessagesError] = useState(false);

  const [loadError, setLoadError] = useState(false);

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const [reloadVersion, setReloadVersion] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const operationRef = useRef(false);
  const mountedRef = useRef(false);

  const skipLoadRef = useRef<string | null>(null);

  const toastRef = useRef(showToast);

  const firstName = user?.full_name?.trim().split(/\s+/)[0] || "Friend";

  const busy = sending || working || loading || messagesLoading;

  const canSend =
    Boolean(user) &&
    Boolean(aiStatus?.configured) &&
    !busy &&
    !loadError &&
    !messagesError;

  const Icon = assistantType === "general" ? Bot : Sparkles;

  // ==========================================
  // LIFECYCLE SAFEGUARDS
  // ==========================================

  useEffect(() => {
    toastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  // ==========================================
  // LOAD CONVERSATIONS
  // ==========================================

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setLoadError(false);

    try {
      const [statusRes, convRes] = await Promise.all([
        apiRequest<AiStatus>("/api/chat/status"),

        apiRequest<{
          conversations: ChatConversation[];
        }>(`/api/chat/${assistantType}/conversations`),
      ]);

      if (!mountedRef.current) return;

      setAiStatus(statusRes);
      setConversations(convRes.conversations);

      setActiveConvId((previous) =>
        previous && convRes.conversations.some((c) => c.id === previous)
          ? previous
          : convRes.conversations[0]?.id || null,
      );
    } catch (err) {
      if (!mountedRef.current) return;

      setLoadError(true);

      toastRef.current(
        err instanceof Error ? err.message : "Failed to load chat.",
        "error",
      );
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [assistantType]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  // ==========================================
  // LOAD MESSAGES
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    setMessagesError(false);

    if (!activeConvId) {
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    if (skipLoadRef.current === activeConvId) {
      skipLoadRef.current = null;
      setMessagesLoading(false);
      return;
    }

    setMessages([]);
    setMessagesLoading(true);

    apiRequest<{ messages: ChatMessage[] }>(
      `/api/chat/conversations/${activeConvId}/messages`,
    )
      .then((result) => {
        if (!cancelled) {
          setMessages(result.messages);
        }
      })
      .catch((err) => {
        if (cancelled) return;

        setMessagesError(true);

        toastRef.current(
          err instanceof Error ? err.message : "Unable to load messages.",
          "error",
        );
      })
      .finally(() => {
        if (!cancelled) {
          setMessagesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeConvId, reloadVersion]);

  // ==========================================
  // CREATE CONVERSATION
  // ==========================================

  const createConversation = async () => {
    const result = await apiRequest<{
      conversation: ChatConversation;
    }>(`/api/chat/${assistantType}/conversations`, {
      method: "POST",
      body: JSON.stringify({
        title:
          assistantType === "general"
            ? "New Assistant Chat"
            : "New Motivation Chat",
      }),
    });

    if (!mountedRef.current) return null;

    skipLoadRef.current = result.conversation.id;

    setConversations((previous) => [result.conversation, ...previous]);

    setMessages([]);
    setMessagesError(false);

    setActiveConvId(result.conversation.id);

    return result.conversation.id;
  };

  const createNewChat = async () => {
    if (!user || busy || loadError || operationRef.current) {
      return;
    }

    operationRef.current = true;
    setWorking(true);

    try {
      await createConversation();

      if (mountedRef.current) {
        setInput("");
      }
    } catch (err) {
      if (mountedRef.current) {
        showToast(
          err instanceof Error ? err.message : "Could not create chat.",
          "error",
        );
      }
    } finally {
      operationRef.current = false;

      if (mountedRef.current) {
        setWorking(false);
      }
    }
  };

  // ==========================================
  // SELECT CONVERSATION
  // ==========================================

  const selectConversation = (id: string) => {
    if (busy || operationRef.current || id === activeConvId) {
      return;
    }

    setMessages([]);
    setMessagesError(false);
    setMessagesLoading(true);
    setInput("");
    setActiveConvId(id);
  };

  // ==========================================
  // CLEAR CURRENT CONVERSATION
  // ==========================================

  const handleClearCurrentConversation = async () => {
    if (!activeConvId || busy || operationRef.current) {
      return;
    }

    operationRef.current = true;
    setWorking(true);

    try {
      await apiRequest(`/api/chat/conversations/${activeConvId}/messages`, {
        method: "DELETE",
      });

      if (!mountedRef.current) return;

      setMessages([]);
      setMessagesError(false);
      setClearConfirmOpen(false);

      showToast("Conversation cleared.", "info");
    } catch (err) {
      if (mountedRef.current) {
        showToast(
          err instanceof Error ? err.message : "Failed to clear conversation.",
          "error",
        );
      }
    } finally {
      operationRef.current = false;

      if (mountedRef.current) {
        setWorking(false);
      }
    }
  };

  // ==========================================
  // DELETE CONVERSATION
  // ==========================================

  const handleDeleteConversation = async () => {
    if (!deleteTarget || busy || operationRef.current) {
      return;
    }

    const id = deleteTarget;

    operationRef.current = true;
    setWorking(true);

    try {
      await apiRequest(`/api/chat/conversations/${id}`, {
        method: "DELETE",
      });

      if (!mountedRef.current) return;

      const remaining = conversations.filter((c) => c.id !== id);

      setConversations(remaining);
      setDeleteTarget(null);

      if (activeConvId === id) {
        setMessages([]);
        setMessagesError(false);
        setInput("");

        const nextId = remaining[0]?.id || null;

        setMessagesLoading(Boolean(nextId));

        setActiveConvId(nextId);
      }

      showToast("Chat deleted.", "info");
    } catch (err) {
      if (mountedRef.current) {
        showToast(
          err instanceof Error ? err.message : "Failed to delete chat.",
          "error",
        );
      }
    } finally {
      operationRef.current = false;

      if (mountedRef.current) {
        setWorking(false);
      }
    }
  };

  // ==========================================
  // SEND MESSAGE
  // ==========================================

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();

    if (!content || !canSend || operationRef.current) {
      return;
    }

    if (content.length > 4000) {
      showToast("Messages must be at most 4000 characters.", "error");
      return;
    }

    operationRef.current = true;
    setSending(true);

    const optimisticId = `temp-${Date.now()}`;

    try {
      let convId = activeConvId;

      if (!convId) {
        convId = await createConversation();
      }

      if (!convId || !mountedRef.current) {
        return;
      }

      setInput("");

      const optimisticUser: ChatMessage = {
        id: optimisticId,
        conversation_id: convId,
        role: "user",
        content,
        created_at: new Date().toISOString(),
      };

      setMessages((previous) => [...previous, optimisticUser]);

      const result = await apiRequest<{
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
        conversation: ChatConversation;
      }>(`/api/chat/conversations/${convId}/send`, {
        method: "POST",
        body: JSON.stringify({
          content,
        }),
      });

      if (!mountedRef.current) return;

      setMessages((previous) => [
        ...previous.filter((m) => m.id !== optimisticId),
        result.userMessage,
        result.assistantMessage,
      ]);

      setConversations((previous) => [
        result.conversation,
        ...previous.filter((c) => c.id !== result.conversation.id),
      ]);
    } catch (err) {
      if (!mountedRef.current) return;

      setMessages((previous) => previous.filter((m) => m.id !== optimisticId));

      setInput(content);

      showToast(
        err instanceof Error ? err.message : "AI request failed.",
        "error",
      );
    } finally {
      operationRef.current = false;

      if (mountedRef.current) {
        setSending(false);
      }
    }
  };

  // ==========================================
  // CHAT INTERFACE
  // ==========================================

  return (
    <div className="space-y-4">
      {/* AI Setup Banner */}

      {aiStatus && !aiStatus.configured && (
        <div
          className="dn-card p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            borderColor: "var(--accent)",
            backgroundColor: "var(--accent-soft)",
          }}
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{
                color: "var(--accent)",
              }}
            />

            <div>
              <h3 className="text-sm font-bold">
                AI Integration Setup Required
              </h3>

              <p
                className="text-xs mt-1 leading-relaxed"
                style={{
                  color: "var(--text-secondary)",
                }}
              >
                DayNest uses real Gemini responses. Save your Gemini API key in{" "}
                <strong>Settings - AI Integration</strong> to start chatting.
                Other AI providers are not supported for chat yet.
              </p>
            </div>
          </div>

          <Link
            to="/settings"
            className="dn-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center"
          >
            <Settings className="w-3.5 h-3.5" />

            <span>Configure AI in Settings</span>
          </Link>
        </div>
      )}

      {/* Loading Error */}

      {loadError && (
        <div className="dn-card p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">Unable to load AI chat. Please try again.</p>

          <button
            type="button"
            disabled={busy}
            onClick={() => void loadConversations()}
            className="dn-btn-secondary px-4 py-2 text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* Privacy Information */}

      <div
        className="text-xs px-1 leading-relaxed"
        style={{
          color: "var(--text-muted)",
        }}
      >
        {preferences.private_mode !== false
          ? "Privacy Mode ON: Gemini receives your first name and current message, without automatic task, roadmap, habit or previous chat context."
          : "Privacy Mode OFF: Gemini may receive limited task, roadmap, habit and recent conversation context."}{" "}
        <Link to="/settings" className="underline">
          Privacy settings
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Conversation History Sidebar */}

        <div className="lg:col-span-4 xl:col-span-3 dn-card p-3.5 flex flex-col max-h-56 lg:max-h-[680px]">
          <button
            type="button"
            onClick={createNewChat}
            disabled={!user || busy || loadError}
            className="dn-btn-primary w-full py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 mb-3 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />

            <span>New Chat</span>
          </button>

          <div
            className="text-[11px] font-bold uppercase tracking-wider px-1 mb-2"
            style={{
              color: "var(--text-muted)",
            }}
          >
            Chat History ({conversations.length})
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-0.5">
            {loading ? (
              <div className="h-24 animate-pulse opacity-50" />
            ) : conversations.length === 0 ? (
              <p
                className="text-xs p-3 text-center"
                style={{
                  color: "var(--text-muted)",
                }}
              >
                No past conversations yet. Start chatting!
              </p>
            ) : (
              conversations.map((c) => {
                const active = c.id === activeConvId;

                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl border transition-all"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-soft)"
                        : "transparent",
                      borderColor: active
                        ? "var(--accent)"
                        : "var(--border-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => selectConversation(c.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <MessageSquare
                        className="w-3.5 h-3.5 shrink-0"
                        style={{
                          color: "var(--accent)",
                        }}
                      />

                      <span className="text-xs font-semibold truncate">
                        {c.title}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setDeleteTarget(c.id)}
                      className="p-1 opacity-50 hover:opacity-100 text-rose-500 disabled:opacity-20"
                      title="Delete conversation"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Main Chat Interface */}

        <div className="lg:col-span-8 xl:col-span-9 dn-card flex flex-col h-[72vh] min-h-[440px] max-h-[680px] overflow-hidden">
          {/* Chat Header */}

          <div
            className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
            style={{
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-fg)",
                }}
              >
                <Icon className="w-5 h-5" />
              </div>

              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{title}</div>

                <div
                  className="text-[11px] truncate"
                  style={{
                    color: "var(--text-muted)",
                  }}
                >
                  {aiStatus?.configured
                    ? `Provider: ${aiStatus.provider} (${aiStatus.model})`
                    : subtitle}
                </div>
              </div>
            </div>

            {activeConvId && messages.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setClearConfirmOpen(true)}
                className="dn-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />

                <span>Clear</span>
              </button>
            )}
          </div>

          {/* Messages Area */}

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {loading || messagesLoading ? (
              <div
                className="h-full flex items-center justify-center text-sm"
                style={{
                  color: "var(--text-muted)",
                }}
              >
                Loading conversation...
              </div>
            ) : messagesError ? (
              <div className="text-sm text-center space-y-3">
                <p>Unable to load this conversation.</p>

                <button
                  type="button"
                  disabled={busy}
                  className="dn-btn-secondary px-4 py-2"
                  onClick={() => setReloadVersion((previous) => previous + 1)}
                >
                  Reload Chat
                </button>
              </div>
            ) : messages.length === 0 && !sending ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <h3 className="text-lg font-extrabold">
                  {assistantType === "general"
                    ? `Hi ${firstName}! How can I help you today?`
                    : `Hey ${firstName}, I'm right here in your corner.`}
                </h3>

                <p
                  className="text-xs sm:text-sm mt-1.5"
                  style={{
                    color: "var(--text-secondary)",
                  }}
                >
                  {subtitle}
                </p>

                {/* Starter Prompts */}

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                  {starterPrompts.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => sendMessage(prompt)}
                      disabled={!canSend}
                      className="text-left p-3 rounded-xl border text-xs font-medium hover:opacity-90 transition-all disabled:opacity-50"
                      style={{
                        borderColor: "var(--border-subtle)",
                        backgroundColor: "var(--bg-muted)",
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {/* Message Bubbles */}

                {messages.map((m) => {
                  const isUser = m.role === "user";

                  return (
                    <div
                      key={m.id}
                      className={`flex ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isUser ? "rounded-br-sm" : "rounded-bl-sm border"
                        }`}
                        style={
                          isUser
                            ? {
                                backgroundColor: "var(--accent)",
                                color: "var(--accent-fg)",
                              }
                            : {
                                backgroundColor: "var(--bg-muted)",
                                borderColor: "var(--border-subtle)",
                                color: "var(--text-primary)",
                              }
                        }
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })}

                {/* AI Typing Animation */}

                {sending && (
                  <div className="flex justify-start" role="status">
                    <div
                      className="rounded-2xl rounded-bl-sm border px-4 py-3 text-xs font-medium flex items-center gap-2"
                      style={{
                        backgroundColor: "var(--bg-muted)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />

                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:150ms]" />

                        <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:300ms]" />
                      </span>

                      <span>
                        {assistantType === "general"
                          ? `Thinking for ${firstName}...`
                          : `Writing encouragement for ${firstName}...`}
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Bar */}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-3.5 border-t flex items-end gap-2.5"
            style={{
              borderColor: "var(--border-subtle)",
            }}
          >
            <textarea
              rows={1}
              value={input}
              maxLength={4000}
              aria-label="Chat message"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={
                sending
                  ? "Waiting for AI response..."
                  : aiStatus?.configured
                    ? `Message ${title} as ${firstName}...`
                    : "Configure Gemini in Settings to enable chat..."
              }
              disabled={!canSend}
              className="dn-input flex-1 px-4 py-2.5 text-sm resize-none max-h-32"
            />

            <button
              type="submit"
              disabled={!canSend || !input.trim()}
              className="dn-btn-primary p-2.5 px-4 inline-flex items-center gap-1.5 text-sm shrink-0 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />

              <span className="hidden sm:inline">Send</span>
            </button>
          </form>

          {/* AI Disclaimer */}

          <div
            className="px-4 pb-2 text-center text-[10px]"
            style={{
              color: "var(--text-muted)",
            }}
          >
            AI can make mistakes. Avoid sharing passwords, API keys or sensitive
            information.
          </div>
        </div>
      </div>

      {/* Clear Conversation Confirmation */}

      <ConfirmModal
        open={clearConfirmOpen}
        title="Clear Conversation"
        message="Remove all messages in this conversation? This cannot be undone."
        confirmLabel="Clear Messages"
        onConfirm={handleClearCurrentConversation}
        onCancel={() => {
          if (!operationRef.current) {
            setClearConfirmOpen(false);
          }
        }}
      />

      {/* Delete Conversation Confirmation */}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Conversation"
        message="Permanently delete this conversation and all its messages? This cannot be undone."
        confirmLabel="Delete Conversation"
        onConfirm={handleDeleteConversation}
        onCancel={() => {
          if (!operationRef.current) {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}

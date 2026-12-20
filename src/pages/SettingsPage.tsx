import { unregisterPush } from "../lib/push";
import React, { useState } from "react";
import {
  Palette,
  User as UserIcon,
  Lock,
  Bell,
  Bot,
  Shield,
  Sun,
  Moon,
  Check,
  Download,
  LogOut,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { useNotifications } from "../context/NotificationContext";
import { THEMES } from "../lib/themes";
import { apiRequest } from "../lib/api";
import { supabase } from "../lib/supabase";
import { ConfirmModal } from "../components/ConfirmModal";
import type { ColorMode, ThemeId } from "../types";

type SettingsTab =
  | "appearance"
  | "profile"
  | "notifications"
  | "ai"
  | "privacy";

export function SettingsPage() {
  const {
    user,
    setUser,
    preferences,
    updatePreferences,
    logout,
    refreshAuth,
    aiConfigLoading,
    aiConfigError,
    refreshAiConfig,
  } = useAuth();

  const { theme, colorMode, applyTheme } = useTheme();
  const { showToast } = useToast();
  const { permission, supported, requestPermission } = useNotifications();
  const navigate = useNavigate();

  const [tab, setTab] = useState<SettingsTab>("appearance");

  // Profile form
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [timezone, setTimezone] = useState(user?.timezone || "UTC");
  const [savingProfile, setSavingProfile] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [emailChangePending, setEmailChangePending] = useState(false);

  React.useEffect(() => {
    setEmail(user?.email || "");
  }, [user?.email]);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  // AI config form
  const [aiProvider, setAiProvider] = useState(
    preferences.ai_provider || "gemini",
  );
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiModel, setAiModel] = useState(preferences.ai_model || "");
  const [testingAi, setTestingAi] = useState(false);
  const [savingAi, setSavingAi] = useState(false);
  const [removingAi, setRemovingAi] = useState(false);
  const [removeAiOpen, setRemoveAiOpen] = useState(false);

  const aiOperation = React.useRef(false);

  const aiBusy = savingAi || removingAi || testingAi || aiConfigLoading;

  const canKeepExistingKey =
    preferences.has_user_ai_key === true &&
    preferences.ai_provider === aiProvider;

  const canTestAi =
    canKeepExistingKey &&
    aiProvider === "gemini" &&
    aiModel.trim() === (preferences.ai_model || "") &&
    aiApiKey.trim() === "";

  React.useEffect(() => {
    setAiProvider(preferences.ai_provider || "gemini");
    setAiModel(preferences.ai_model || "");
    setAiApiKey("");
    setRemoveAiOpen(false);
  }, [
    user?.id,
    preferences.ai_provider,
    preferences.ai_model,
    preferences.has_user_ai_key,
  ]);

  React.useEffect(() => {
    if (tab !== "ai") {
      setAiApiKey("");
      setRemoveAiOpen(false);
    }
  }, [tab]);

  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState("");

  const deleteOperation = React.useRef(false);

  React.useEffect(() => {
    setDeletePassword("");
    setDeleteAccountError("");
    setDeleteAccountOpen(false);
  }, [user?.id, tab]);

  const handleSelectTheme = (themeId: ThemeId, defaultMode: ColorMode) => {
    applyTheme(themeId, defaultMode);
    showToast("Theme saved to your account.", "success");
  };

  const handleModeToggle = (mode: ColorMode) => {
    applyTheme(theme, mode);
    showToast(
      `${mode === "dark" ? "Dark" : "Light"} variation applied.`,
      "success",
    );
  };
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      showToast("Please log in again.", "error");
      return;
    }

    const cleanName = fullName.trim();
    const cleanBio = bio.trim();
    const cleanTimezone = timezone.trim();

    if (!cleanName) {
      showToast("Full name is required.", "error");
      return;
    }

    try {
      new Intl.DateTimeFormat("en-US", {
        timeZone: cleanTimezone,
      });
    } catch {
      showToast(
        "Enter a valid timezone, such as Asia/Kolkata or UTC.",
        "error",
      );
      return;
    }

    setSavingProfile(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user || authData.user.id !== user.id) {
        throw new Error("Please log in again.");
      }

      if (
        email.trim().toLowerCase() !== (authData.user.email ?? "").toLowerCase()
      ) {
        throw new Error("Email changes will be available separately.");
      }

      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: cleanName,
          bio: cleanBio,
          timezone: cleanTimezone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", authData.user.id)
        .select("full_name, bio, timezone, updated_at")
        .single();

      if (error) throw error;

      setUser((previous) =>
        previous && previous.id === authData.user.id
          ? {
              ...previous,
              full_name: data.full_name ?? "",
              bio: data.bio ?? "",
              timezone: data.timezone ?? "UTC",
              updated_at: data.updated_at,
            }
          : previous,
      );

      setFullName(data.full_name ?? "");
      setBio(data.bio ?? "");
      setTimezone(data.timezone ?? "UTC");

      showToast("Profile details saved!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update profile.",
        "error",
      );
    } finally {
      setSavingProfile(false);
    }
  };
  const handleVerifyEmail = async () => {
    try {
      const { data, error } = await supabase.auth.getUser();

      if (error) throw error;

      if (!data.user?.email || data.user.id !== user?.id) {
        throw new Error("Please log in again.");
      }

      if (data.user.email_confirmed_at) {
        await refreshAuth();

        showToast("Your email is already verified.", "success");

        return;
      }

      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: data.user.email,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      });

      if (resendError) throw resendError;

      showToast("Verification email sent. Check your inbox.", "info");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to send verification email.",
        "error",
      );
    }
  };
  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || changingEmail) return;

    const cleanEmail = newEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast("Enter a valid email address.", "error");
      return;
    }

    if (cleanEmail === user.email.toLowerCase()) {
      showToast("Enter a different email address.", "error");
      return;
    }

    if (!emailPassword) {
      showToast("Enter your current password.", "error");
      return;
    }

    setChangingEmail(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user?.email || authData.user.id !== user.id) {
        throw new Error("Please log in again.");
      }

      const { data: verified, error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: authData.user.email,
          password: emailPassword,
        });

      if (verifyError) {
        throw new Error("Current password verification failed.");
      }

      if (verified.user?.id !== user.id) {
        throw new Error("Account verification failed.");
      }

      const { error: updateError } = await supabase.auth.updateUser(
        { email: cleanEmail },
        {
          emailRedirectTo: `${window.location.origin}/settings`,
        },
      );

      if (updateError) throw updateError;

      setEmailPassword("");
      setNewEmail("");
      setEmailChangePending(true);

      showToast("Email change requested. Check both email inboxes.", "info");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to request email change.",
        "error",
      );
    } finally {
      setChangingEmail(false);
    }
  };
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      showToast("Please log in again.", "error");
      return;
    }

    if (!currentPassword) {
      showToast("Enter your current password.", "error");
      return;
    }

    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters.", "error");
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match.", "error");
      return;
    }

    if (currentPassword === newPassword) {
      showToast(
        "Choose a password different from your current password.",
        "error",
      );
      return;
    }

    setSavingPass(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (
        !authData.user ||
        authData.user.id !== user.id ||
        !authData.user.email
      ) {
        throw new Error("Please log in again.");
      }

      const { data: verified, error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: authData.user.email,
          password: currentPassword,
        });

      if (verifyError) {
        throw new Error(
          "Current password verification failed. Check your password and try again.",
        );
      }

      if (verified.user?.id !== user.id) {
        throw new Error("Account verification failed.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      showToast("Password updated successfully!", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to change password.",
        "error",
      );
    } finally {
      setSavingPass(false);
    }
  };
  const handleSaveAiConfig = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || aiBusy || aiConfigError || aiOperation.current) {
      return;
    }

    const cleanKey = aiApiKey.trim();
    const cleanModel = aiModel.trim();

    if (!["gemini", "openai", "anthropic"].includes(aiProvider)) {
      showToast("Select a supported AI provider.", "error");
      return;
    }

    if (!cleanKey && !canKeepExistingKey) {
      showToast("Enter an API key for the selected provider.", "error");
      return;
    }

    if (
      cleanKey &&
      (cleanKey.length < 10 || cleanKey.length > 4096 || /\s/.test(cleanKey))
    ) {
      showToast("Please enter a valid API key.", "error");
      return;
    }

    if (
      cleanModel.length > 150 ||
      (cleanModel && !/^[a-zA-Z0-9._:/-]+$/.test(cleanModel))
    ) {
      showToast("Please enter a valid model name.", "error");
      return;
    }

    aiOperation.current = true;
    setSavingAi(true);

    try {
      const result = await apiRequest<{
        success: boolean;
        has_user_ai_key: boolean;
        ai_provider: string | null;
        ai_model: string | null;
      }>("/api/profile/ai-config", {
        method: "PUT",
        body: JSON.stringify({
          provider: aiProvider,
          apiKey: cleanKey,
          model: cleanModel,
          baseUrl: "",
        }),
      });

      if (result.success !== true || result.has_user_ai_key !== true) {
        throw new Error("AI configuration could not be confirmed.");
      }

      setAiApiKey("");
      setAiProvider(result.ai_provider || "gemini");
      setAiModel(result.ai_model || "");

      await refreshAiConfig();

      showToast(
        "AI configuration saved securely. Connection not tested yet.",
        "success",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save AI configuration.",
        "error",
      );
    } finally {
      aiOperation.current = false;
      setSavingAi(false);
    }
  };

  const handleTestAiConnection = async () => {
    if (!user || aiBusy || aiConfigError || aiOperation.current || !canTestAi) {
      return;
    }

    aiOperation.current = true;
    setTestingAi(true);

    try {
      const result = await apiRequest<{
        success: boolean;
        connected: boolean;
        provider: string;
        model: string;
        message: string;
        reply: string;
      }>("/api/chat/test", {
        method: "POST",
      });

      if (result.success !== true || result.connected !== true) {
        throw new Error("AI connection could not be confirmed.");
      }

      showToast(
        "Gemini connected successfully! Model: " + result.model,
        "success",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "AI connection test failed.",
        "error",
      );
    } finally {
      aiOperation.current = false;
      setTestingAi(false);
    }
  };

  const handleClearAiConfig = async () => {
    if (
      !user ||
      aiBusy ||
      aiConfigError ||
      aiOperation.current ||
      !preferences.has_user_ai_key
    ) {
      return;
    }

    aiOperation.current = true;
    setRemovingAi(true);
    setRemoveAiOpen(false);

    try {
      const result = await apiRequest<{
        success: boolean;
        configured: boolean;
        has_user_ai_key: boolean;
      }>("/api/profile/ai-config", {
        method: "PUT",
        body: JSON.stringify({ clearKey: true }),
      });

      if (
        result.success !== true ||
        result.configured !== false ||
        result.has_user_ai_key !== false
      ) {
        throw new Error("AI configuration removal could not be confirmed.");
      }

      setAiApiKey("");
      setAiProvider("gemini");
      setAiModel("");

      await refreshAiConfig();

      showToast("Personal AI configuration removed.", "info");
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : "Failed to remove AI configuration.",
        "error",
      );
    } finally {
      aiOperation.current = false;
      setRemovingAi(false);
    }
  };

  const handleClearHistory = async (type: "general" | "motivation") => {
    try {
      await apiRequest(`/api/chat/${type}/history`, { method: "DELETE" });
      showToast(
        `${type === "general" ? "AI Assistant" : "Motivation Companion"} history cleared.`,
        "info",
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to clear history",
        "error",
      );
    }
  };

  const handleExportData = async () => {
    try {
      const data = await apiRequest<unknown>("/api/profile/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "daynest-export.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Your DayNest data export has started.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Export failed", "error");
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || deleteOperation.current) return;

    if (!deletePassword) {
      setDeleteAccountError("Enter your current password.");
      return;
    }

    deleteOperation.current = true;
    setDeletingAccount(true);
    setDeleteAccountError("");

    const password = deletePassword;
    const accountId = user.id;

    setDeletePassword("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session || session.user.id !== accountId) {
        throw new Error("Please log in again.");
      }

      const {
        data: { user: verifiedUser },
        error: authError,
      } = await supabase.auth.getUser(session.access_token);

      if (authError || verifiedUser?.id !== accountId) {
        throw new Error("Your session could not be verified.");
      }

      const { data, error } = await supabase.functions.invoke("daynest-ai", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: {
          action: "delete-account",
          confirm: true,
          password,
        },
      });

      if (error) {
        let message = "Account deletion could not be confirmed.";

        if (error.context instanceof Response) {
          const result = await error.context.json().catch(() => null);

          if (typeof result?.error === "string") {
            message = result.error;
          }
        }

        throw new Error(message);
      }

      if (data?.success !== true) {
        throw new Error("Account deletion could not be confirmed.");
      }

      setDeleteAccountOpen(false);
      setDeleteAccountError("");

      // The account no longer exists.
      // Clear the local authentication session.

      try {
        if (user?.id) await unregisterPush(user.id).catch(console.warn);
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Continue to the authentication refresh.
      }

      setUser(null);

      showToast(
        "Your DayNest account has been permanently deleted.",
        "success",
      );

      navigate("/signup", { replace: true });
    } catch (err) {
      setDeleteAccountError(
        err instanceof Error ? err.message : "Unable to delete your account.",
      );
    } finally {
      deleteOperation.current = false;
      setDeletingAccount(false);
      setDeletePassword("");
    }
  };

  const TABS: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "appearance", label: "Themes & Mode", icon: Palette },
    { id: "profile", label: "Profile & Password", icon: UserIcon },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "ai", label: "AI Integration", icon: Bot },
    { id: "privacy", label: "Privacy & Data", icon: Shield },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Settings</h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
          Personalize your themes, light/dark variations, profile, reminders,
          and AI integrations.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border transition-all"
              style={
                active
                  ? {
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-fg)",
                      borderColor: "var(--accent)",
                    }
                  : {
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-secondary)",
                      borderColor: "var(--border-subtle)",
                    }
              }
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Appearance */}
      {tab === "appearance" && (
        <div className="space-y-5">
          <div className="dn-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-bold">Light & Dark Variation</h2>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Every DayNest theme supports both light and dark modes.
                </p>
              </div>
              <div
                className="flex items-center gap-2 p-1 rounded-xl"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <button
                  onClick={() => handleModeToggle("light")}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  style={
                    colorMode === "light"
                      ? {
                          backgroundColor: "var(--accent)",
                          color: "var(--accent-fg)",
                        }
                      : undefined
                  }
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  onClick={() => handleModeToggle("dark")}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  style={
                    colorMode === "dark"
                      ? {
                          backgroundColor: "var(--accent)",
                          color: "var(--accent-fg)",
                        }
                      : undefined
                  }
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
              </div>
            </div>

            <h3 className="text-sm font-bold mb-3">
              Select Your Aesthetic Theme
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {THEMES.map((t) => {
                const selected = theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => handleSelectTheme(t.id, t.defaultMode)}
                    className="text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3"
                    style={{
                      borderColor: selected
                        ? "var(--accent)"
                        : "var(--border-subtle)",
                      backgroundColor: selected
                        ? "var(--accent-soft)"
                        : "var(--bg-elevated)",
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {t.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-5 h-5 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {selected && (
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-fg)",
                          }}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold">{t.name}</div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {t.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Profile & Password */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSaveProfile} className="dn-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Profile Details</h2>
              {user?.email_verified ? (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500">
                  Email Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleVerifyEmail}
                  className="text-xs font-semibold underline"
                  style={{ color: "var(--accent)" }}
                >
                  Verify Email Now
                </button>
              )}
            </div>

            <div>
              <label
                className="text-xs font-semibold block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Full Name (used by AI greetings)
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="dn-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label
                className="text-xs font-semibold block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Email Address
              </label>
              <input
                type="email"
                required
                readOnly
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="dn-input w-full px-3.5 py-2 text-sm opacity-75 cursor-not-allowed"
              />
              <p
                className="text-xs mt-1"
                style={{ color: "var(--text-muted)" }}
              >
                Email changes require separate security verification.
              </p>
            </div>

            <div>
              <label
                className="text-xs font-semibold block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Focus / Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., Learning Python & Machine Learning"
                className="dn-input w-full px-3.5 py-2 text-sm resize-none"
              />
            </div>

            <div>
              <label
                className="text-xs font-semibold block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Timezone
              </label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="dn-input w-full px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="dn-btn-primary px-5 py-2 text-sm"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <div className="space-y-5">
            <form
              onSubmit={handleChangePassword}
              className="dn-card p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Lock
                    className="w-4 h-4"
                    style={{ color: "var(--accent)" }}
                  />
                  Change Password
                </h2>
                <button
                  type="button"
                  onClick={() => setShowPasswords((s) => !s)}
                  className="text-xs inline-flex items-center gap-1 opacity-70 hover:opacity-100"
                >
                  {showPasswords ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  {showPasswords ? "Hide" : "Show"}
                </button>
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Current Password
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  New Password
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Confirm New Password
                </label>
                <input
                  type={showPasswords ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingPass}
                className="dn-btn-primary px-5 py-2 text-sm"
              >
                {savingPass ? "Updating..." : "Update Password"}
              </button>
            </form>
            <form
              onSubmit={handleChangeEmail}
              className="dn-card p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Shield
                    className="w-4 h-4"
                    style={{ color: "var(--accent)" }}
                  />
                  Change Email Address
                </h2>

                <p
                  className="text-xs mt-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  For your security, confirmation is required from both your
                  current and new email addresses.
                </p>
              </div>

              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  New Email Address
                </label>

                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Enter your new email"
                  autoComplete="email"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Current Password
                </label>

                <input
                  type="password"
                  required
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Confirm your current password"
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              {emailChangePending && (
                <div
                  className="rounded-xl p-3 text-xs"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--text-primary)",
                  }}
                >
                  Confirmation requested. Check both email inboxes and complete
                  the verification process. Your current email remains active
                  until confirmation is complete.
                </div>
              )}

              <button
                type="submit"
                disabled={changingEmail}
                className="dn-btn-primary px-5 py-2 text-sm"
              >
                {changingEmail ? "Requesting..." : "Request Email Change"}
              </button>
            </form>

            <div className="dn-card p-6 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold">Sign Out of DayNest</h3>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Your tasks, notes, and theme remain safely saved.
                </p>
              </div>
              <button
                onClick={async () => {
                  await logout();
                  navigate("/login");
                }}
                className="dn-btn-secondary px-4 py-2 text-xs text-rose-500 inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Notifications */}
      {tab === "notifications" && (
        <div className="dn-card p-6 max-w-2xl space-y-5">
          <h2 className="text-lg font-bold">
            Notifications & Reminder Preferences
          </h2>

          <div
            className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div>
              <div className="text-sm font-bold">
                Browser Permission:{" "}
                <span className="capitalize" style={{ color: "var(--accent)" }}>
                  {permission}
                </span>
              </div>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Required for desktop push alerts when reminders become due.
              </p>
            </div>
            {supported && permission !== "granted" && (
              <button
                onClick={async () => {
                  const res = await requestPermission();
                  showToast(
                    `Notification permission: ${res}`,
                    res === "granted" ? "success" : "info",
                  );
                }}
                className="dn-btn-primary px-4 py-2 text-xs"
              >
                Allow Notifications
              </button>
            )}
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold">
                Enable Reminder Alerts
              </div>
              <div
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Check due reminders automatically while DayNest is open
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.notifications_enabled}
              onChange={(e) =>
                updatePreferences({ notifications_enabled: e.target.checked })
              }
              className="w-4 h-4 accent-current"
            />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold">Reminder Sound</div>
              <div
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Allow sound when reminder notifications appear
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.reminder_sound}
              onChange={(e) =>
                updatePreferences({
                  reminder_sound: e.target.checked,
                })
              }
              className="w-4 h-4 accent-current"
            />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold">
                Daily Summary & Reflection
              </div>
              <div
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Show daily progress highlights on Dashboard & Motivation Corner
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.daily_summary_enabled}
              onChange={(e) =>
                updatePreferences({ daily_summary_enabled: e.target.checked })
              }
              className="w-4 h-4 accent-current"
            />
          </label>

          <div>
            <label
              className="text-xs font-semibold block mb-1.5"
              style={{ color: "var(--text-secondary)" }}
            >
              Default Snooze Duration (minutes)
            </label>
            <select
              value={preferences.default_snooze_minutes}
              onChange={(e) =>
                updatePreferences({
                  default_snooze_minutes: Number(e.target.value),
                })
              }
              className="dn-input px-3.5 py-2 text-sm w-44"
            >
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>1 hour</option>
            </select>
          </div>
        </div>
      )}

      {/* Tab 4: AI Integration */}
      {tab === "ai" && (
        <form
          onSubmit={handleSaveAiConfig}
          autoComplete="off"
          className="dn-card p-6 max-w-2xl space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">AI Provider Integration</h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Your API key is encrypted on the server before storage. Saved
                keys are never returned to the browser.
              </p>
            </div>

            {!aiConfigLoading &&
              !aiConfigError &&
              preferences.has_user_ai_key && (
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500">
                  Personal Key Stored
                </span>
              )}
          </div>

          {aiConfigLoading && (
            <div
              role="status"
              className="rounded-xl p-3 text-xs"
              style={{
                backgroundColor: "var(--bg-muted)",
                color: "var(--text-secondary)",
              }}
            >
              Loading your saved AI configuration...
            </div>
          )}

          {aiConfigError && (
            <div
              role="alert"
              className="rounded-xl p-3 space-y-2 bg-rose-500/10"
            >
              <p className="text-xs text-rose-500">{aiConfigError}</p>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void refreshAiConfig()}
                className="dn-btn-secondary px-3 py-1.5 text-xs"
              >
                Retry
              </button>
            </div>
          )}

          <fieldset
            disabled={aiBusy || Boolean(aiConfigError) || !user}
            className="space-y-4 disabled:opacity-60"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ai-provider"
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Provider
                </label>

                <select
                  id="ai-provider"
                  value={aiProvider}
                  onChange={(e) => {
                    const provider = e.target.value;
                    setAiProvider(provider);
                    setAiApiKey("");
                    setAiModel(
                      provider === preferences.ai_provider
                        ? preferences.ai_model || ""
                        : "",
                    );
                  }}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                >
                  <option value="gemini">Google Gemini</option>
                  <option value="openai" disabled>OpenAI (not available yet)</option>
                  <option value="anthropic" disabled>Anthropic Claude (not available yet)</option>
                  <option value="ollama" disabled>
                    Local Ollama (not available yet)
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ai-model"
                  className="text-xs font-semibold block mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Model (optional override)
                </label>

                <input
                  id="ai-model"
                  type="text"
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  placeholder="Leave blank for default model"
                  maxLength={150}
                  className="dn-input w-full px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ai-api-key"
                className="text-xs font-semibold block mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                API Key{" "}
                {canKeepExistingKey
                  ? "(leave blank to keep existing key)"
                  : "*"}
              </label>

              <input
                id="ai-api-key"
                type="password"
                value={aiApiKey}
                onChange={(e) => setAiApiKey(e.target.value)}
                placeholder="Paste your API key..."
                autoComplete="new-password"
                spellCheck={false}
                maxLength={4096}
                className="dn-input w-full px-3.5 py-2 text-sm font-mono"
              />

              {preferences.has_user_ai_key && !canKeepExistingKey && (
                <p
                  className="text-xs mt-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Changing providers requires a new API key. Saving replaces
                  your previous configuration.
                </p>
              )}
            </div>

            <div
              className="rounded-xl p-3 text-xs space-y-1"
              style={{
                backgroundColor: "var(--bg-muted)",
                color: "var(--text-secondary)",
              }}
            >
              <p className="font-semibold">
                Gemini connection testing is available.
              </p>
              <p>
                Save your Gemini API key and model, then click Test Connection.
                The test sends a small sample prompt and may use API quota.
              </p>
              <p>
                OpenAI and Anthropic live testing, and AI chat functionality,
                are coming next.
              </p>
              <p>
                Local Ollama and custom provider URLs are currently unavailable.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="submit"
                disabled={aiBusy}
                className="dn-btn-primary px-4 py-2 text-sm"
              >
                {savingAi ? "Saving..." : "Save AI Config"}
              </button>

              <button
                type="button"
                disabled={aiBusy || !canTestAi}
                onClick={handleTestAiConnection}
                title={
                  canTestAi
                    ? "Test your saved Gemini connection"
                    : "Save your Gemini configuration before testing"
                }
                className="dn-btn-secondary px-4 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {testingAi ? "Testing..." : "Test Connection"}
              </button>

              {preferences.has_user_ai_key && (
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={() => setRemoveAiOpen(true)}
                  className="dn-btn-secondary px-4 py-2 text-sm text-rose-500"
                >
                  {removingAi ? "Removing..." : "Remove Personal Key"}
                </button>
              )}
            </div>
          </fieldset>
        </form>
      )}

      <ConfirmModal
        open={removeAiOpen}
        title="Remove Personal AI Key"
        message="This removes your saved API key and provider configuration from DayNest. It does not revoke the key at your AI provider or delete your chat history."
        confirmLabel="Remove Key"
        onConfirm={handleClearAiConfig}
        onCancel={() => setRemoveAiOpen(false)}
      />

      {/* Tab 5: Privacy & Data */}
      {tab === "privacy" && (
        <div className="dn-card p-6 max-w-2xl space-y-5">
          <h2 className="text-lg font-bold">Privacy & Data Controls</h2>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold">
                AI Context Privacy Mode
              </div>
              <div
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                When enabled, only your name is shared with AI chatbots (tasks
                and roadmaps are withheld).
              </div>
            </div>
            <input
              type="checkbox"
              checked={preferences.private_mode}
              onChange={(e) =>
                updatePreferences({ private_mode: e.target.checked })
              }
              className="w-4 h-4 accent-current"
            />
          </label>

          <div
            className="flex flex-wrap gap-2.5 pt-2 border-t"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <button
              type="button"
              onClick={handleExportData}
              className="dn-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export My Data (JSON)
            </button>
            <button
              onClick={() => handleClearHistory("general")}
              className="dn-btn-secondary px-4 py-2 text-xs"
            >
              Clear AI Assistant History
            </button>
            <button
              onClick={() => handleClearHistory("motivation")}
              className="dn-btn-secondary px-4 py-2 text-xs"
            >
              Clear Motivation Chat History
            </button>
          </div>

          <div
            className="pt-4 border-t flex items-center justify-between gap-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <div>
              <div className="text-sm font-bold text-rose-500">
                Delete Account
              </div>
              <div
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Permanently erase your DayNest profile and all saved records.
              </div>
            </div>
            <button
              onClick={() => setDeleteAccountOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Account
            </button>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteAccountOpen}
        title="Permanently Delete Account"
        message="This will permanently delete your DayNest account, profile, tasks, notes, calendar events, roadmaps, reminders, habits, chat histories and saved AI configuration. This cannot be undone."
        confirmLabel="Delete My Account"
        loading={deletingAccount}
        confirmDisabled={!deletePassword || !user}
        onConfirm={handleDeleteAccount}
        onCancel={() => {
          if (deleteOperation.current) return;

          setDeletePassword("");
          setDeleteAccountError("");
          setDeleteAccountOpen(false);
        }}
      >
        <div className="space-y-3">
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Export your data before deleting your account if you want to keep a
            copy.
          </p>

          <label
            htmlFor="delete-account-password"
            className="block text-xs font-semibold"
          >
            Confirm your current password
          </label>

          <input
            id="delete-account-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your current password"
            value={deletePassword}
            maxLength={4096}
            disabled={deletingAccount}
            onChange={(e) => {
              setDeletePassword(e.target.value);
              setDeleteAccountError("");
            }}
            className="dn-input w-full px-3.5 py-2.5 text-sm"
          />

          {deleteAccountError && (
            <div
              role="alert"
              className="rounded-xl p-3 text-xs text-rose-500 bg-rose-500/10"
            >
              {deleteAccountError}
            </div>
          )}

          <p className="text-xs font-semibold text-rose-500">
            Warning: Account deletion is permanent.
          </p>
        </div>
      </ConfirmModal>
    </div>
  );
}

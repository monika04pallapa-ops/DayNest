import { unregisterPush } from "../lib/push";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase } from "../lib/supabase";
import { getAiConfiguration } from "../lib/aiApi";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { ColorMode, ThemeId, User, UserPreferences } from "../types";
import { ThemeProvider } from "./ThemeContext";

// ==========================================
// DEFAULT USER PREFERENCES
// ==========================================

const DEFAULT_PREFS: UserPreferences = {
  theme: "lavender-dream",
  color_mode: "light",
  notifications_enabled: true,
  reminder_sound: true,
  default_snooze_minutes: 15,
  daily_summary_enabled: true,
  private_mode: false,
  dashboard_layout: [
    "stats",
    "tasks",
    "habits",
    "calendar",
    "roadmaps",
    "reminders",
    "shortcuts",
    "quote",
  ],
};

// ==========================================
// SAFE AI CONFIGURATION METADATA
// ==========================================

type AiMetadata = Pick<
  UserPreferences,
  "ai_provider" | "ai_model" | "ai_base_url" | "has_user_ai_key"
>;

const DEFAULT_AI_METADATA: AiMetadata = {
  ai_provider: null,
  ai_model: null,
  ai_base_url: null,
  has_user_ai_key: false,
};

const PREFERENCE_FIELDS = [
  "theme",
  "color_mode",
  "notifications_enabled",
  "reminder_sound",
  "default_snooze_minutes",
  "daily_summary_enabled",
  "private_mode",
  "dashboard_layout",
] as const;

function filterPreferences(
  partial: Partial<UserPreferences>,
): Partial<UserPreferences> {
  return Object.fromEntries(
    PREFERENCE_FIELDS.filter((field) => partial[field] !== undefined).map(
      (field) => [field, partial[field]],
    ),
  ) as Partial<UserPreferences>;
}

// ==========================================
// AUTH CONTEXT INTERFACE
// ==========================================

interface AuthContextValue {
  user: User | null;
  preferences: UserPreferences;
  loading: boolean;

  aiConfigLoading: boolean;
  aiConfigError: string | null;
  refreshAiConfig: () => Promise<void>;

  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<{ needsVerification: boolean }>;

  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  updatePreferences: (partial: Partial<UserPreferences>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ==========================================
// AUTH PROVIDER
// ==========================================

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const [basePreferences, setBasePreferences] =
    useState<UserPreferences>(DEFAULT_PREFS);

  const [loading, setLoading] = useState(true);

  const [aiMetadata, setAiMetadata] = useState<AiMetadata>(DEFAULT_AI_METADATA);

  const [aiConfigLoading, setAiConfigLoading] = useState(false);

  const [aiConfigError, setAiConfigError] = useState<string | null>(null);

  const activeUserId = useRef<string | null>(null);
  const accountRequestId = useRef(0);
  const aiRequestId = useRef(0);

  // Merge ordinary preferences with safe AI metadata.

  const preferences: UserPreferences = {
    ...basePreferences,
    ...aiMetadata,
  };

  // ========================================
  // RESET ACCOUNT STATE
  // ========================================

  const resetAccount = useCallback(() => {
    accountRequestId.current += 1;
    aiRequestId.current += 1;

    activeUserId.current = null;

    setUser(null);
    setBasePreferences(DEFAULT_PREFS);
    setAiMetadata(DEFAULT_AI_METADATA);
    setAiConfigLoading(false);
    setAiConfigError(null);
  }, []);

  // ========================================
  // LOAD SECURE AI CONFIGURATION METADATA
  // ========================================

  const loadAiConfig = useCallback(async (userId: string) => {
    if (activeUserId.current !== userId) {
      return;
    }

    const requestId = ++aiRequestId.current;

    setAiConfigLoading(true);
    setAiConfigError(null);

    try {
      const config = await getAiConfiguration();

      if (
        activeUserId.current !== userId ||
        aiRequestId.current !== requestId
      ) {
        return;
      }

      setAiMetadata({
        ai_provider: config.ai_provider ?? null,
        ai_model: config.ai_model ?? null,
        ai_base_url: config.ai_base_url ?? null,
        has_user_ai_key: config.has_user_ai_key === true,
      });
    } catch {
      if (
        activeUserId.current !== userId ||
        aiRequestId.current !== requestId
      ) {
        return;
      }

      setAiMetadata(DEFAULT_AI_METADATA);

      setAiConfigError("Unable to load AI configuration. Please try again.");
    } finally {
      if (
        activeUserId.current === userId &&
        aiRequestId.current === requestId
      ) {
        setAiConfigLoading(false);
      }
    }
  }, []);

  const refreshAiConfig = useCallback(async () => {
    const userId = activeUserId.current;

    if (!userId) {
      return;
    }

    await loadAiConfig(userId);
  }, [loadAiConfig]);

  // ========================================
  // LOAD USER ACCOUNT
  // ========================================

  const loadAccount = useCallback(
    async (account: SupabaseUser | null) => {
      if (!account) {
        resetAccount();
        return;
      }

      const requestId = ++accountRequestId.current;

      if (activeUserId.current !== account.id) {
        aiRequestId.current += 1;

        activeUserId.current = account.id;

        setUser(null);
        setBasePreferences(DEFAULT_PREFS);
        setAiMetadata(DEFAULT_AI_METADATA);
        setAiConfigLoading(true);
        setAiConfigError(null);
      }

      const [profile, prefs] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", account.id).single(),

        supabase
          .from("user_preferences")
          .select("*")
          .eq("user_id", account.id)
          .single(),
      ]);

      if (
        accountRequestId.current !== requestId ||
        activeUserId.current !== account.id
      ) {
        return;
      }

      if (profile.error) {
        throw new Error(profile.error.message);
      }

      if (prefs.error) {
        throw new Error(prefs.error.message);
      }

      setUser({
        id: account.id,
        email: account.email ?? "",
        full_name: profile.data.full_name ?? "",
        bio: profile.data.bio ?? "",
        timezone: profile.data.timezone ?? "UTC",
        email_verified: Boolean(account.email_confirmed_at),
        created_at: profile.data.created_at,
        updated_at: profile.data.updated_at,
      });

      setBasePreferences({
        ...DEFAULT_PREFS,
        ...filterPreferences(prefs.data),
      });

      // AI loading is independent of normal account loading.
      // An AI service failure must not block DayNest.

      void loadAiConfig(account.id);
    },
    [loadAiConfig, resetAccount],
  );

  // ========================================
  // REFRESH AUTHENTICATION
  // ========================================

  const refreshAuth = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.getSession();

      if (error) throw error;

      await loadAccount(data.session?.user ?? null);
    } catch (error) {
      console.error("DayNest account loading failed:", error);

      resetAccount();
    } finally {
      setLoading(false);
    }
  }, [loadAccount, resetAccount]);

  // ========================================
  // AUTH STATE LISTENER
  // ========================================

  useEffect(() => {
    void refreshAuth();

    let timer: ReturnType<typeof setTimeout> | undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") {
        return;
      }

      if (timer) {
        clearTimeout(timer);
      }

      if (event === "SIGNED_OUT") {
        resetAccount();
        setLoading(false);
        return;
      }

      timer = setTimeout(() => {
        void refreshAuth();
      }, 0);
    });

    return () => {
      if (timer) {
        clearTimeout(timer);
      }

      subscription.unsubscribe();
    };
  }, [refreshAuth, resetAccount]);

  // ========================================
  // LOGIN
  // ========================================

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    await loadAccount(data.user);
  };

  // ========================================
  // GOOGLE LOGIN
  // ========================================

  const loginWithGoogle = async (_credential: string) => {
    throw new Error("Google sign-in is not configured yet.");
  };

  // ========================================
  // REGISTER
  // ========================================

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    if (payload.password !== payload.confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName,
        },

        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) throw error;

    if (data.session) {
      await loadAccount(data.user);
    }

    return {
      needsVerification: !data.session,
    };
  };

  // ========================================
  // LOGOUT
  // ========================================

  const logout = async () => {
    const session = await supabase.auth.getUser();
    if(session.data.user) await unregisterPush(session.data.user.id).catch(console.warn);
    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    resetAccount();
  };

  // ========================================
  // UPDATE ORDINARY USER PREFERENCES
  // ========================================

  const updatePreferences = async (partial: Partial<UserPreferences>) => {
    const safePartial = filterPreferences(partial);

    if (Object.keys(safePartial).length === 0) {
      return;
    }

    if (!user) {
      setBasePreferences((prev) => ({
        ...prev,
        ...safePartial,
      }));

      return;
    }

    const userId = user.id;

    if (activeUserId.current !== userId) {
      throw new Error("Your account session changed. Please try again.");
    }

    const { data, error } = await supabase
      .from("user_preferences")
      .update(safePartial)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw error;

    if (activeUserId.current !== userId) {
      return;
    }

    setBasePreferences({
      ...DEFAULT_PREFS,
      ...filterPreferences(data),
    });
  };

  // ========================================
  // THEME CHANGE
  // ========================================

  const handleThemeChange = (theme: ThemeId, colorMode: ColorMode) => {
    updatePreferences({
      theme,
      color_mode: colorMode,
    }).catch(() => {});
  };

  // ========================================
  // PROVIDER
  // ========================================

  return (
    <AuthContext.Provider
      value={{
        user,
        preferences,
        loading,

        aiConfigLoading,
        aiConfigError,
        refreshAiConfig,

        login,
        loginWithGoogle,
        register,
        logout,
        refreshAuth,
        setUser,
        updatePreferences,
      }}
    >
      <ThemeProvider
        theme={preferences.theme}
        colorMode={preferences.color_mode}
        onChange={handleThemeChange}
      >
        {children}
      </ThemeProvider>
    </AuthContext.Provider>
  );
}

// ==========================================
// AUTH HOOK
// ==========================================

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return ctx;
}

import { supabase } from "./supabase";
import { ApiError } from "./api";

export interface AiConfiguration {
  configured: boolean;
  ai_provider: string | null;
  ai_model: string | null;
  ai_base_url: string | null;
  has_user_ai_key: boolean;
  updated_at?: string | null;
  success?: boolean;
}

export interface AiConnectionResult {
  success: boolean;
  connected: boolean;
  provider: string;
  model: string;
  message: string;
  reply: string;
}

async function invokeAiFunction<T>(body: Record<string, unknown>): Promise<T> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session) {
    throw new ApiError("Please log in to continue.", 401);
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(session.access_token);

  if (authError || !user) {
    throw new ApiError("Please log in to continue.", 401);
  }

  const { data, error } = await supabase.functions.invoke("daynest-ai", {
    body,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (error) {
    let status = 500;
    let message = "Unable to communicate with the AI service.";

    const context = (error as { context?: unknown }).context;

    if (context instanceof Response) {
      status = context.status;

      try {
        const responseBody = await context.json();

        if (typeof responseBody?.error === "string") {
          message = responseBody.error;
        }
      } catch {
        // Keep the safe default error message.
      }

      if (status === 401) {
        message = "Your session has expired. Please log in again.";
      }
    }

    throw new ApiError(message, status);
  }

  if (!data || typeof data !== "object") {
    throw new ApiError("Invalid response from the AI service.", 502);
  }

  const {
    data: { user: currentUser },
    error: currentAuthError,
  } = await supabase.auth.getUser();

  if (currentAuthError || !currentUser || currentUser.id !== user.id) {
    throw new ApiError("Your account session changed. Please try again.", 401);
  }

  return data as T;
}

// ==========================================
// AI CONFIGURATION
// ==========================================

export async function getAiConfiguration(): Promise<AiConfiguration> {
  return invokeAiFunction<AiConfiguration>({
    action: "get-config",
  });
}

export async function testAiConnection(): Promise<AiConnectionResult> {
  return invokeAiFunction<AiConnectionResult>({
    action: "test-connection",
  });
}

// ==========================================
// AI API ROUTER
// ==========================================

export async function aiApiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const route = path.split("?")[0].replace(/\/+$/, "");

  const method = (options.method || "GET").toUpperCase();

  // Get saved AI configuration.

  if (route === "/api/profile/ai-config" && method === "GET") {
    return invokeAiFunction<T>({
      action: "get-config",
    });
  }

  // Save or remove AI configuration.

  if (route === "/api/profile/ai-config" && method === "PUT") {
    let payload: Record<string, unknown>;

    try {
      if (typeof options.body !== "string") {
        throw new Error("Invalid request body.");
      }

      const parsed = JSON.parse(options.body);

      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Invalid request body.");
      }

      payload = parsed;
    } catch {
      throw new ApiError("Invalid AI configuration data.", 400);
    }

    if (payload.clearKey === true) {
      return invokeAiFunction<T>({
        action: "clear-config",
      });
    }

    return invokeAiFunction<T>({
      action: "save-config",
      provider: payload.provider,
      apiKey: payload.apiKey,
      model: payload.model,
      baseUrl: payload.baseUrl,
    });
  }

  // ==========================================
  // CHAT STATUS
  // ==========================================

  if (route === "/api/chat/status" && method === "GET") {
    const config = await getAiConfiguration();

    const configured =
      config.configured &&
      config.has_user_ai_key &&
      config.ai_provider === "gemini";

    return {
      configured,
      provider: config.ai_provider,
      model: configured
        ? config.ai_model || "gemini-3.5-flash-lite"
        : config.ai_model,
    } as T;
  }

  // Test saved AI provider connection.

  if (route === "/api/chat/test" && method === "POST") {
    return invokeAiFunction<T>({
      action: "test-connection",
    });
  }

  // ==========================================
  // ASSISTANT CONVERSATION ROUTES
  // ==========================================

  const assistantRoute = route.match(
    /^\/api\/chat\/(general|motivation)\/(conversations|history)$/,
  );

  if (assistantRoute) {
    const assistantType = assistantRoute[1];
    const resource = assistantRoute[2];

    // List conversations.

    if (resource === "conversations" && method === "GET") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "list",
        assistantType,
      });
    }

    // Create a conversation.

    if (resource === "conversations" && method === "POST") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "create",
        assistantType,
      });
    }

    // Clear one assistant's entire history.

    if (resource === "history" && method === "DELETE") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "clear-history",
        assistantType,
      });
    }
  }

  // ==========================================
  // INDIVIDUAL CONVERSATION ROUTES
  // ==========================================

  const conversationRoute = route.match(
    /^\/api\/chat\/conversations\/([a-fA-F0-9-]{36})(?:\/(messages|send))?$/,
  );

  if (conversationRoute) {
    const conversationId = conversationRoute[1];
    const resource = conversationRoute[2];

    // Load conversation messages.

    if (resource === "messages" && method === "GET") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "messages",
        conversationId,
      });
    }

    // Clear conversation messages.

    if (resource === "messages" && method === "DELETE") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "clear-messages",
        conversationId,
      });
    }

    // Delete an entire conversation.

    if (!resource && method === "DELETE") {
      return invokeAiFunction<T>({
        action: "chat",
        operation: "delete",
        conversationId,
      });
    }

    // ==========================================
    // SEND MESSAGE TO AI
    // ==========================================

    if (resource === "send" && method === "POST") {
      let content: string;

      try {
        if (typeof options.body !== "string") {
          throw new Error("Invalid request body.");
        }

        const payload = JSON.parse(options.body);

        if (typeof payload?.content !== "string") {
          throw new Error("Invalid message.");
        }

        content = payload.content.trim();
      } catch {
        throw new ApiError("Invalid message.", 400);
      }

      if (!content || content.length > 4000) {
        throw new ApiError(
          "Enter a message between 1 and 4000 characters.",
          400,
        );
      }

      return invokeAiFunction<T>({
        action: "chat",
        operation: "send",
        conversationId,
        content,
      });
    }
  }

  // Unsupported AI route.

  throw new ApiError("This AI feature is not connected yet.", 503);
}

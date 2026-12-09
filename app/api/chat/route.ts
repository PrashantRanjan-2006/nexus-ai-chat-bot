import { NextRequest, NextResponse } from "next/server";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { streamGeminiChat } from "@/lib/gemini/client";
import { MODEL_DEFAULTS } from "@/lib/gemini/config";
import { enforceRateLimit, getAuthContext } from "@/lib/security/auth-guard";
import { createSupabaseAdminClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const rateLimited = await enforceRateLimit(req, auth, "chat", 30);
  if (rateLimited) return rateLimited;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add your Google Gemini API key to .env.local to enable AI responses.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const startTime = Date.now();
  const encoder = new TextEncoder();
  const abortController = new AbortController();

  req.signal.addEventListener("abort", () => {
    abortController.abort();
  });

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      let totalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

      try {
        for await (const event of streamGeminiChat({
          ...parsed.data,
          signal: abortController.signal,
        })) {
          if (event.type === "usage" && event.usage) {
            totalUsage = event.usage;
          }
          sendEvent(event as unknown as Record<string, unknown>);
        }

        // Record usage log in Supabase if configured and non-guest
        if (isSupabaseServerConfigured() && !auth.isGuest) {
          const admin = createSupabaseAdminClient();
          if (admin) {
            const modelId = MODEL_DEFAULTS[parsed.data.modelTier] || MODEL_DEFAULTS.balanced;
            await admin.from("usage_logs").insert({
              user_id: auth.userId,
              endpoint: "/api/chat",
              model: modelId,
              prompt_tokens: totalUsage.promptTokens,
              completion_tokens: totalUsage.completionTokens,
              total_tokens: totalUsage.totalTokens,
              status_code: 200,
              latency_ms: Date.now() - startTime,
            });
          }
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "An unexpected Gemini API error occurred.";
        const friendly = message.includes("API_KEY_INVALID")
          ? "The configured GEMINI_API_KEY is invalid. Please check your server configuration."
          : message.includes("RESOURCE_EXHAUSTED") || message.includes("429")
          ? "Gemini API quota exhausted or rate-limited. Please retry shortly."
          : message;
        sendEvent({ type: "error", error: friendly });
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

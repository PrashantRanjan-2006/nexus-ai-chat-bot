import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { checkRateLimit } from "./rate-limit";

export interface AuthContext {
  userId: string;
  email: string;
  isGuest: boolean;
  isAdmin: boolean;
}

export async function getAuthContext(req: NextRequest): Promise<AuthContext> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const adminEmails = (process.env.ADMIN_EMAILS || "")
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean);
        const isAdmin = Boolean(user.email && adminEmails.includes(user.email.toLowerCase()));
        return {
          userId: user.id,
          email: user.email || "",
          isGuest: false,
          isAdmin,
        };
      }
    }
  }

  // Restricted guest mode scoped to client IP / session cookie
  const guestId = req.cookies.get("nexus_guest_id")?.value || `guest_${ip}`;
  return {
    userId: guestId,
    email: "guest@nexusai.local",
    isGuest: true,
    isAdmin: false,
  };
}

export async function enforceRateLimit(
  req: NextRequest,
  context: AuthContext,
  bucket: string,
  limit = 30
): Promise<NextResponse | null> {
  const effectiveLimit = context.isGuest ? Math.min(limit, 15) : limit;
  const rl = await checkRateLimit(`${bucket}:${context.userId}`, effectiveLimit, 60);

  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "Rate limit exceeded. Please wait a moment before sending more requests.",
        retryAfterMs: Math.max(1000, rl.resetAt - Date.now()),
      },
      { status: 429 }
    );
  }
  return null;
}

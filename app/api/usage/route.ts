import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("usage_logs")
        .select("model, prompt_tokens, completion_tokens, total_tokens, status_code, latency_ms, created_at")
        .eq("user_id", auth.userId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const logs = data || [];
      const totalTokens = logs.reduce((sum, l) => sum + (l.total_tokens || 0), 0);
      const totalRequests = logs.length;

      return NextResponse.json({
        totalTokens,
        totalRequests,
        logs,
      });
    }
  }

  return NextResponse.json({
    totalTokens: 0,
    totalRequests: 0,
    logs: [],
    mode: "local",
  });
}

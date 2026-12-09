import { NextResponse } from "next/server";
import { validateStartupEnv } from "@/lib/security/sanitize";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  const envStatus = validateStartupEnv();
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      supabase: isSupabaseServerConfigured(),
      redis: Boolean(process.env.REDIS_URL),
    },
    warnings: envStatus.warnings,
  });
}

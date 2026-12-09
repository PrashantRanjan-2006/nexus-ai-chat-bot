import { NextRequest, NextResponse } from "next/server";
import { getModelCatalog } from "@/lib/gemini/config";
import { listLiveGeminiModels } from "@/lib/gemini/client";
import { getAuthContext } from "@/lib/security/auth-guard";

export async function GET(req: NextRequest) {
  await getAuthContext(req);
  const catalog = getModelCatalog();
  const checkLive = req.nextUrl.searchParams.get("live") === "true";

  let discoveredModels: Array<{ name: string; displayName?: string }> = [];
  if (checkLive && process.env.GEMINI_API_KEY) {
    try {
      discoveredModels = await listLiveGeminiModels();
    } catch {
      // Return catalog even if live listing fails
    }
  }

  return NextResponse.json({
    models: catalog,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    discoveredModels,
  });
}

import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, enforceRateLimit } from "@/lib/security/auth-guard";
import { MODEL_DEFAULTS } from "@/lib/gemini/config";

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const limited = await enforceRateLimit(req, auth, "voice", 15);
  if (limited) return limited;

  const hasKey = Boolean(process.env.GEMINI_API_KEY);
  return NextResponse.json({
    liveModel: MODEL_DEFAULTS.live,
    geminiConfigured: hasKey,
    // Never send raw API keys to the browser; browser uses server-mediated turn audio or Web Speech fallback
    transportMode: hasKey ? "server-mediated-audio" : "browser-speech-fallback",
    supportedVoices: ["Aoede", "Charon", "Fenrir", "Kore", "Puck"],
  });
}

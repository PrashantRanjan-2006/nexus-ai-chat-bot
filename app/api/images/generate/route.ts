import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, enforceRateLimit } from "@/lib/security/auth-guard";
import { imageGenerateSchema } from "@/lib/validation/schemas";
import { generateImageWithGemini } from "@/lib/gemini/client";

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const limited = await enforceRateLimit(req, auth, "images", 10);
  if (limited) return limited;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error: "GEMINI_API_KEY is not configured. Image generation requires a valid Gemini API key.",
      },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = imageGenerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Prompt must be between 3 and 2000 characters." }, { status: 400 });
  }

  try {
    const result = await generateImageWithGemini(parsed.data.prompt);
    return NextResponse.json({
      image: `data:${result.mimeType};base64,${result.base64}`,
      mimeType: result.mimeType,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Image generation failed with the configured Gemini image model.",
      },
      { status: 502 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext, enforceRateLimit } from "@/lib/security/auth-guard";
import { streamGeminiChat } from "@/lib/gemini/client";
import { attachmentSchema } from "@/lib/validation/schemas";

const analyzeSchema = z.object({
  task: z.enum(["summarize", "extract_tables", "qa", "notes", "translate"]),
  question: z.string().max(4000).optional(),
  targetLanguage: z.string().max(60).optional(),
  attachments: z.array(attachmentSchema).min(1).max(5),
});

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const limited = await enforceRateLimit(req, auth, "analyze", 20);
  if (limited) return limited;

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = analyzeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid analysis request" }, { status: 400 });
  }

  const prompts: Record<string, string> = {
    summarize: "Provide a structured executive summary with key takeaways and page/section references where determinable.",
    extract_tables: "Extract all structured tables from the attached document(s) as clean Markdown tables.",
    qa: parsed.data.question || "Generate 10 high-value questions and answers based on this document.",
    notes: "Generate organized study/reference notes with headings and bullet points from this document.",
    translate: `Translate the core content of this document into ${parsed.data.targetLanguage || "Hindi"} while preserving structure.`,
  };

  let output = "";
  for await (const ev of streamGeminiChat({
    messages: [{ role: "user", content: prompts[parsed.data.task], attachments: parsed.data.attachments }],
    mode: "document",
    modelTier: "balanced",
  })) {
    if (ev.type === "delta" && ev.text) output += ev.text;
  }

  return NextResponse.json({ analysis: output });
}

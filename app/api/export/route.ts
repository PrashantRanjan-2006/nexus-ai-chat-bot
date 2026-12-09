import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/security/auth-guard";

const exportSchema = z.object({
  title: z.string().min(1).max(200),
  format: z.enum(["markdown", "txt", "json"]),
  messages: z.array(
    z.object({
      role: z.string(),
      content: z.string(),
      createdAt: z.string().optional(),
    })
  ),
});

export async function POST(req: NextRequest) {
  await getAuthContext(req);
  const body = await req.json().catch(() => null);
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export request" }, { status: 400 });
  }

  const { title, format, messages } = parsed.data;
  let content = "";
  let contentType = "text/plain; charset=utf-8";
  let ext = "txt";

  if (format === "json") {
    content = JSON.stringify({ title, exportedAt: new Date().toISOString(), messages }, null, 2);
    contentType = "application/json; charset=utf-8";
    ext = "json";
  } else if (format === "markdown") {
    content =
      `# ${title}\n\n` +
      messages
        .map((m) => `### ${m.role === "user" ? "User" : "Nexus AI"}\n\n${m.content}\n`)
        .join("\n---\n\n");
    contentType = "text/markdown; charset=utf-8";
    ext = "md";
  } else {
    content =
      `${title}\n${"=".repeat(title.length)}\n\n` +
      messages
        .map((m) => `[${m.role.toUpperCase()}]\n${m.content}\n`)
        .join("\n----------------------------------------\n\n");
  }

  const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60) || "conversation";

  return new NextResponse(content, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${safeSlug}.${ext}"`,
    },
  });
}

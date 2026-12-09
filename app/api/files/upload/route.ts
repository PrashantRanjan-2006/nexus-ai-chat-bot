import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import ExcelJS from "exceljs";
import { getAuthContext, enforceRateLimit } from "@/lib/security/auth-guard";
import { sanitizeFilename, validateUploadFile } from "@/lib/security/sanitize";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const limited = await enforceRateLimit(req, auth, "upload", 20);
  if (limited) return limited;

  const formData = await req.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const check = validateUploadFile({
    name: file.name,
    type: file.type,
    size: file.size,
  });

  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const safeName = sanitizeFilename(file.name);
  const fileId = crypto.randomUUID();

  let extractedText: string | undefined;
  let base64Data: string | undefined;

  try {
    if (
      file.type === "text/plain" ||
      file.type === "text/csv" ||
      file.type === "text/markdown" ||
      file.type === "application/json"
    ) {
      extractedText = buffer.toString("utf-8").slice(0, 100000);
    } else if (
      file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value.slice(0, 100000);
    } else if (
      file.type ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      const workbook = new ExcelJS.Workbook();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await workbook.xlsx.load(buffer as any);
      const lines: string[] = [];
      workbook.eachSheet((sheet) => {
        lines.push(`--- Sheet: ${sheet.name} ---`);
        sheet.eachRow((row, rowNumber) => {
          if (rowNumber <= 500) {
            const values = Array.isArray(row.values) ? row.values.slice(1) : [];
            lines.push(values.map((v) => String(v ?? "")).join(" | "));
          }
        });
      });
      extractedText = lines.join("\n").slice(0, 100000);
    } else {
      // Images, PDFs, Audio, Video -> pass inlineData base64 for Gemini native multimodal
      base64Data = buffer.toString("base64");
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? `Failed to parse file: ${err.message}`
            : "Failed to process uploaded file.",
      },
      { status: 422 }
    );
  }

  let storagePath: string | undefined;
  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const path = `${auth.userId}/${fileId}-${safeName}`;
      const { error: uploadErr } = await supabase.storage
        .from("attachments")
        .upload(path, buffer, { contentType: file.type, upsert: false });
      if (!uploadErr) {
        storagePath = path;
        await supabase.from("attachments").insert({
          id: fileId,
          user_id: auth.userId,
          file_name: safeName,
          mime_type: file.type,
          size_bytes: file.size,
          storage_path: path,
          extracted_text: extractedText || null,
        });
      }
    }
  }

  return NextResponse.json(
    {
      attachment: {
        id: fileId,
        name: safeName,
        mimeType: file.type,
        size: file.size,
        extractedText,
        base64Data,
        storagePath,
      },
    },
    { status: 201 }
  );
}

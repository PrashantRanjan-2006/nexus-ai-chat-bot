import { describe, it, expect } from "vitest";
import { sanitizeFilename, validateUploadFile } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { chatRequestSchema } from "@/lib/validation/schemas";

describe("Security & Validation", () => {
  it("sanitizes dangerous filenames", () => {
    expect(sanitizeFilename("../../etc/passwd")).not.toContain("..");
    expect(sanitizeFilename("my file (1).pdf")).toBe("my_file__1_.pdf");
  });

  it("validates allowed MIME types and file size", () => {
    expect(
      validateUploadFile({ name: "doc.pdf", type: "application/pdf", size: 1024 }).valid
    ).toBe(true);
    expect(
      validateUploadFile({ name: "script.exe", type: "application/x-msdownload", size: 1024 }).valid
    ).toBe(false);
    expect(
      validateUploadFile({ name: "huge.pdf", type: "application/pdf", size: 25 * 1024 * 1024 }).valid
    ).toBe(false);
  });

  it("enforces in-memory rate limiting when Redis is unset", async () => {
    const key = `test-user-${Date.now()}`;
    const r1 = await checkRateLimit(key, 2, 60);
    const r2 = await checkRateLimit(key, 2, 60);
    const r3 = await checkRateLimit(key, 2, 60);
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
  });

  it("validates chat request payloads with Zod", () => {
    const valid = chatRequestSchema.safeParse({
      messages: [{ role: "user", content: "Hello Nexus" }],
      mode: "coding",
      modelTier: "advanced",
    });
    expect(valid.success).toBe(true);

    const invalid = chatRequestSchema.safeParse({
      messages: [],
      mode: "unknown_mode",
    });
    expect(invalid.success).toBe(false);
  });
});

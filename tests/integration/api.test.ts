import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getHealth } from "@/app/api/health/route";
import { GET as getModels } from "@/app/api/models/route";
import { POST as postChat } from "@/app/api/chat/route";
import { POST as postExport } from "@/app/api/export/route";

describe("API Route Integration", () => {
  it("GET /api/health returns service status", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe("ok");
    expect(data.services).toBeDefined();
  });

  it("GET /api/models returns model catalog", async () => {
    const req = new NextRequest("http://localhost:3000/api/models");
    const res = await getModels(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.models)).toBe(true);
    expect(data.models.length).toBeGreaterThanOrEqual(5);
  });

  it("POST /api/chat returns 503 with clear message if GEMINI_API_KEY is missing", async () => {
    const origKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const req = new NextRequest("http://localhost:3000/api/chat", {
      method: "POST",
      body: JSON.stringify({
        messages: [{ role: "user", content: "Hello" }],
      }),
    });
    const res = await postChat(req);
    expect(res.status).toBe(503);
    const data = await res.json();
    expect(data.code).toBe("MISSING_API_KEY");

    if (origKey) process.env.GEMINI_API_KEY = origKey;
  });

  it("POST /api/export generates downloadable markdown", async () => {
    const req = new NextRequest("http://localhost:3000/api/export", {
      method: "POST",
      body: JSON.stringify({
        title: "Test Chat",
        format: "markdown",
        messages: [{ role: "user", content: "Hi" }],
      }),
    });
    const res = await postExport(req);
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("# Test Chat");
  });
});

import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { memoryCreateSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("saved_memories")
        .select("id, user_id, content, category, created_at, updated_at")
        .eq("user_id", auth.userId)
        .order("updated_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ memories: data || [] });
    }
  }

  return NextResponse.json({ memories: [], mode: "local" });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const body = await req.json().catch(() => null);
  const parsed = memoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid memory entry" }, { status: 400 });
  }

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("saved_memories")
        .insert({
          user_id: auth.userId,
          content: parsed.data.content,
          category: parsed.data.category,
        })
        .select("id, user_id, content, category, created_at, updated_at")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ memory: data }, { status: 201 });
    }
  }

  return NextResponse.json(
    {
      memory: {
        id: crypto.randomUUID(),
        userId: auth.userId,
        ...parsed.data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      mode: "local",
    },
    { status: 201 }
  );
}

import { NextRequest, NextResponse } from "next/server";
import { getAuthContext, enforceRateLimit } from "@/lib/security/auth-guard";
import { createConversationSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("user_id", auth.userId)
        .order("updated_at", { ascending: false })
        .limit(100);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ conversations: data || [] });
    }
  }

  return NextResponse.json({ conversations: [], mode: "local" });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const limited = await enforceRateLimit(req, auth, "conversations", 40);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("conversations")
        .insert({
          user_id: auth.userId,
          title: parsed.data.title,
          mode: parsed.data.mode,
          model_tier: parsed.data.modelTier,
          folder_id: parsed.data.folderId || null,
          assistant_id: parsed.data.assistantId || null,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ conversation: data }, { status: 201 });
    }
  }

  return NextResponse.json(
    {
      conversation: {
        id: crypto.randomUUID(),
        userId: auth.userId,
        ...parsed.data,
        isPinned: false,
        isArchived: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      mode: "local",
    },
    { status: 201 }
  );
}

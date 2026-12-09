import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { assistantCreateSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await getAuthContext(req);

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("custom_assistants")
        .select("*")
        .or(`user_id.eq.${auth.userId},is_public.eq.true`)
        .order("created_at", { ascending: false });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ assistants: data || [] });
    }
  }

  return NextResponse.json({ assistants: [], mode: "local" });
}

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const body = await req.json().catch(() => null);
  const parsed = assistantCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid assistant payload" }, { status: 400 });
  }

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("custom_assistants")
        .insert({
          user_id: auth.userId,
          name: parsed.data.name,
          icon: parsed.data.icon,
          description: parsed.data.description,
          system_instructions: parsed.data.systemInstructions,
          preferred_tier: parsed.data.preferredTier,
          conversation_starters: parsed.data.conversationStarters,
          allowed_tools: parsed.data.allowedTools,
          response_style: parsed.data.responseStyle,
        })
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ assistant: data }, { status: 201 });
    }
  }

  return NextResponse.json(
    {
      assistant: {
        id: crypto.randomUUID(),
        userId: auth.userId,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      },
      mode: "local",
    },
    { status: 201 }
  );
}

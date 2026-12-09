import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { updateConversationSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (parsed.data.title !== undefined) updates.title = parsed.data.title;
      if (parsed.data.folderId !== undefined) updates.folder_id = parsed.data.folderId;
      if (parsed.data.isPinned !== undefined) updates.is_pinned = parsed.data.isPinned;
      if (parsed.data.isArchived !== undefined) updates.is_archived = parsed.data.isArchived;
      if (parsed.data.mode !== undefined) updates.mode = parsed.data.mode;
      if (parsed.data.modelTier !== undefined) updates.model_tier = parsed.data.modelTier;

      const { data, error } = await supabase
        .from("conversations")
        .update(updates)
        .eq("id", id)
        .eq("user_id", auth.userId)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      return NextResponse.json({ conversation: data });
    }
  }

  return NextResponse.json({ conversation: { id, ...parsed.data } });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  const { id } = await context.params;

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from("conversations")
        .delete()
        .eq("id", id)
        .eq("user_id", auth.userId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }
  }

  return NextResponse.json({ deleted: true, id });
}

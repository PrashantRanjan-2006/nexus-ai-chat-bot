import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthContext(req);
  const { id } = await context.params;

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: row } = await supabase
        .from("attachments")
        .select("storage_path")
        .eq("id", id)
        .eq("user_id", auth.userId)
        .single();

      if (row?.storage_path) {
        await supabase.storage.from("attachments").remove([row.storage_path]);
      }

      await supabase
        .from("attachments")
        .delete()
        .eq("id", id)
        .eq("user_id", auth.userId);
    }
  }

  return NextResponse.json({ deleted: true, id });
}

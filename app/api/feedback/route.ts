import { NextRequest, NextResponse } from "next/server";
import { getAuthContext } from "@/lib/security/auth-guard";
import { feedbackSchema } from "@/lib/validation/schemas";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const auth = await getAuthContext(req);
  const body = await req.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid feedback payload" }, { status: 400 });
  }

  if (isSupabaseServerConfigured() && !auth.isGuest) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from("message_feedback").upsert({
        message_id: parsed.data.messageId,
        user_id: auth.userId,
        rating: parsed.data.rating,
        comment: parsed.data.comment || null,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ saved: true, ...parsed.data });
}

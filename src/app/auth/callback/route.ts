import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Handles the Supabase auth redirect: exchanges the code for a session, ensures
 * an owners row exists, then routes to onboarding or the Today screen.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/today";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  // Ensure an owners profile row exists for this user (idempotent).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase
      .from("owners")
      .upsert(
        { id: user.id, email: user.email },
        { onConflict: "id", ignoreDuplicates: true },
      );
  }

  return NextResponse.redirect(`${origin}${next}`);
}

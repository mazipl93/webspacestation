import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  completeAuthCallbackSession,
  parseAuthCallbackParams,
} from "@/lib/auth/auth-callback";
import { getAuthContext } from "@/lib/auth/user";
import { canManageUsers } from "@/lib/auth/permissions";

// Exchanges the email-link token (token_hash or PKCE code) for a session cookie.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const params = parseAuthCallbackParams(searchParams);

  try {
    const supabase = await createClient();
    const sessionResult = await completeAuthCallbackSession(supabase, params);

    if (!sessionResult.ok) {
      console.error("[auth/callback]", sessionResult.reason);
      return NextResponse.redirect(`${origin}/login?error=auth`);
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email) {
      return NextResponse.redirect(`${origin}/login?error=auth`);
    }

    const ctx = await getAuthContext({ syncProfile: false });
    if (!ctx.user || !canManageUsers(ctx.user.role)) {
      await supabase.auth.signOut();
      return NextResponse.redirect(`${origin}/`);
    }
    return NextResponse.redirect(`${origin}/admin`);
  } catch (err) {
    console.error("[auth/callback]", err);
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }
}

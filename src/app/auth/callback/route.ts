import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

  let authError = null;

  if (code) {
    // PKCE flow (magic link, OAuth)
    ({ error: authError } = await supabase.auth.exchangeCodeForSession(code));
  } else if (token_hash && type) {
    // OTP flow — used by inviteUserByEmail and password recovery emails
    ({ error: authError } = await supabase.auth.verifyOtp({ token_hash, type }));
  }

  if (!authError) {
    // Invite and password reset both need the user to set a password
    if (type === "invite" || type === "recovery") {
      return NextResponse.redirect(`${origin}/es/personal/activar`);
    }
    return NextResponse.redirect(`${origin}/es/personal/panel`);
  }

  return NextResponse.redirect(`${origin}/es/personal`);
}

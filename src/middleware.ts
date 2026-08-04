import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  // Protect /panel and /admin — redirect to login if no session
  if (
    (path.startsWith("/es/personal/panel") ||
      path.startsWith("/es/personal/admin")) &&
    !user &&
    !path.startsWith("/es/personal/activar")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/es/personal";
    return NextResponse.redirect(url);
  }

  // If already logged in and hits the login page, redirect to panel
  if (path === "/es/personal" && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/es/personal/panel";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/es/personal", "/es/personal/:path*"],
};

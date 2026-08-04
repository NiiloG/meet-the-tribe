import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const { guide_id, password } = await req.json();

  if (!guide_id || typeof guide_id !== "string") {
    return NextResponse.json({ error: "guide_id is required" }, { status: 400 });
  }
  if (!password || typeof password !== "string" || password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  }

  // The service-role client below bypasses RLS completely, so these two checks
  // are the only thing standing between this route and account takeover.
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: me } = await sb
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (me?.role !== "admin") {
    return NextResponse.json({ error: "Admins only" }, { status: 403 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const admin = createAdminClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Restrict to guide accounts so this can't be turned around and used to
  // reset another admin's password.
  const { data: target } = await admin
    .from("profiles")
    .select("role")
    .eq("id", guide_id)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Guide not found" }, { status: 404 });
  }
  if (target.role !== "guide") {
    return NextResponse.json({ error: "Only guide accounts can be reset here" }, { status: 403 });
  }

  const { error } = await admin.auth.admin.updateUserById(guide_id, { password });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

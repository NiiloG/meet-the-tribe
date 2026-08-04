import { createClient } from "@/lib/supabase/server";
import AboutPage from "@/components/AboutPage";

export default async function About() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let staff: { id: string; role: string } | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role === "admin" || profile?.role === "guide") {
      staff = { id: user.id, role: profile.role };
    }
  }

  return <AboutPage staff={staff} />;
}

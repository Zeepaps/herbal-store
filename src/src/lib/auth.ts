import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AdminRole = "owner" | "staff";

// Who is signed in, and are they an admin? Cached per request.
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser(); // validated with Supabase, not just read from the cookie

  if (!user) return { user: null, role: null as AdminRole | null };

  const { data } = await supabase
    .from("admins")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  return { user, role: (data?.role ?? null) as AdminRole | null };
});

// Use at the top of every admin page/layout. Redirects anyone who is not an admin.
export async function requireAdmin() {
  const { user, role } = await getSession();
  if (!user) redirect("/login");
  if (!role) redirect("/login?error=not-admin");
  return { user, role };
}

// Owner-only areas (revenue, staff, settings).
export async function requireOwner() {
  const session = await requireAdmin();
  if (session.role !== "owner") redirect("/admin");
  return session;
}

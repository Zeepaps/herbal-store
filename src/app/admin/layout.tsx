import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

// Reads the signed-in user, so it must run at request time. The Suspense boundary
// lets Next.js prepare the page shell first (required by cacheComponents).
async function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, role } = await requireAdmin();
  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4ee] md:flex-row">
      <AdminSidebar email={user.email ?? ""} role={role} />
      <div className="min-w-0 flex-1 px-5 py-8 md:px-10">{children}</div>
    </div>
  );
}

// Every page under /admin passes through here. Not signed in or not an admin = redirected away.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f3f4ee] p-10 text-ink-soft">Loading…</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

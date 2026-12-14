import { requireAdmin } from "@/lib/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

// Every page under /admin passes through here. Not signed in or not an admin = redirected away.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, role } = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col bg-[#f3f4ee] md:flex-row">
      <AdminSidebar email={user.email ?? ""} role={role} />
      <div className="min-w-0 flex-1 px-5 py-8 md:px-10">{children}</div>
    </div>
  );
}

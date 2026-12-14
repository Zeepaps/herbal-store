"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";

type Item = { href: string; label: string; ready: boolean; ownerOnly?: boolean };

// "ready: false" items show as "Soon" until their pages are built in later steps.
const items: Item[] = [
  { href: "/admin", label: "Dashboard", ready: true },
  { href: "/admin/orders", label: "Orders", ready: false },
  { href: "/admin/products", label: "Products", ready: true },
  { href: "/admin/categories", label: "Categories", ready: true },
  { href: "/admin/inventory", label: "Inventory", ready: false },
  { href: "/admin/customers", label: "Customers", ready: false },
  { href: "/admin/marketing", label: "Emails & marketing", ready: false },
  { href: "/admin/delivery", label: "Delivery", ready: false },
  { href: "/admin/settings", label: "Settings", ready: false, ownerOnly: true },
];

export function AdminSidebar({ email, role }: { email: string; role: "owner" | "staff" }) {
  const pathname = usePathname();

  return (
    <aside className="flex w-full flex-col gap-1 bg-forest-900 px-4 py-7 text-[#d3ddc8] md:min-h-screen md:w-64 md:shrink-0">
      <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-2.5 text-white">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#b7cda7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" />
          <path d="M5 19c3-4 6-7 10-9" />
        </svg>
        <span className="font-serif text-2xl font-bold">[Brand] Admin</span>
      </Link>

      <nav aria-label="Admin" className="flex flex-col gap-1 text-[15px]">
        {items
          .filter((i) => !i.ownerOnly || role === "owner")
          .map((i) => {
            const active = i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href);
            if (!i.ready) {
              return (
                <span key={i.href} className="flex items-center justify-between rounded-[10px] px-3.5 py-3 text-[#8fa383]">
                  {i.label}
                  <span className="rounded-full bg-[#2e4433] px-2 py-0.5 text-[11px] font-semibold text-[#b7cda7]">Soon</span>
                </span>
              );
            }
            return (
              <Link
                key={i.href}
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-[10px] px-3.5 py-3 ${active ? "bg-sage-200 font-semibold text-forest-900" : "hover:bg-[#2e4433]"}`}
              >
                {i.label}
              </Link>
            );
          })}
      </nav>

      <div className="mt-auto flex flex-col gap-3 border-t border-[#2e4433] px-2.5 pt-5 text-sm">
        <div className="flex flex-col">
          <span className="truncate text-white">{email}</span>
          <span className="text-xs capitalize text-[#9fb091]">{role}</span>
        </div>
        <form action={logout}>
          <button type="submit" className="rounded-full border border-[#4e6a55] px-4 py-2 text-sm font-medium text-white hover:bg-[#2e4433]">
            Sign out
          </button>
        </form>
        <Link href="/" className="text-[#9fb091] hover:text-white">
          View storefront
        </Link>
      </div>
    </aside>
  );
}

import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Dashboard | Admin" };

function Card({ label, value, tone = "plain" }: { label: string; value: number | string; tone?: "plain" | "warn" | "bad" }) {
  const tones = {
    plain: "bg-white border-[#e1e3d8] text-forest-900",
    warn: "bg-[#fff7e6] border-[#ebd9a8] text-[#6b4e0f]",
    bad: "bg-[#fbedea] border-[#e7c3bb] text-[#7a2e1f]",
  };
  return (
    <div className={`flex flex-col gap-1.5 rounded-2xl border p-5 ${tones[tone]}`}>
      <span className="text-sm opacity-80">{label}</span>
      <span className="text-3xl font-semibold">{value}</span>
    </div>
  );
}

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [{ count: productCount }, { count: pendingOrders }, { count: paidOrders }, { data: variants }] =
    await Promise.all([
      supabase.from("products").select("*", { count: "exact", head: true }),
      supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending_payment"),
      supabase.from("orders").select("*", { count: "exact", head: true }).in("status", ["paid", "processing"]),
      supabase.from("product_variants").select("stock, low_stock_threshold").eq("is_active", true),
    ]);

  const out = (variants ?? []).filter((v) => v.stock === 0).length;
  const low = (variants ?? []).filter((v) => v.stock > 0 && v.stock <= v.low_stock_threshold).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-4xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-ink-soft">Here is how the store looks right now.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Products" value={productCount ?? 0} />
        <Card label="Orders to fulfil" value={paidOrders ?? 0} />
        <Card label="Low stock" value={low} tone="warn" />
        <Card label="Out of stock" value={out} tone="bad" />
      </div>

      <div className="rounded-2xl border border-[#e1e3d8] bg-white p-6 text-ink-soft">
        <p className="font-semibold text-forest-900">Build progress</p>
        <p className="mt-1 text-sm leading-relaxed">
          Login and the admin area are working. Products, categories and the inventory page come next. Awaiting payment: {pendingOrders ?? 0} orders.
        </p>
      </div>
    </div>
  );
}

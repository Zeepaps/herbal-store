import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { adjustStock } from "./actions";
import { inputCls, btnGhost, btnPrimary, cardCls } from "@/components/admin/ui";

export const metadata = { title: "Inventory | Admin" };

type Filter = "all" | "low" | "out";
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; q?: string; ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const filter: Filter = sp.filter === "low" || sp.filter === "out" ? sp.filter : "all";
  const q = (sp.q ?? "").trim().toLowerCase();

  const supabase = await createClient();
  const [{ data: rows }, { data: moves }] = await Promise.all([
    supabase
      .from("product_variants")
      .select("id, size_label, stock, low_stock_threshold, products(name, code, is_active)")
      .order("stock", { ascending: true }),
    supabase
      .from("stock_movements")
      .select("id, change, reason, note, created_at, product_variants(size_label, products(name))")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const all = (rows ?? []).map((r) => {
    const p = one(r.products);
    return {
      id: r.id as string,
      product: p?.name ?? "(deleted product)",
      code: p?.code ?? "",
      hidden: p ? !p.is_active : false,
      size: r.size_label as string,
      stock: r.stock as number,
      threshold: r.low_stock_threshold as number,
    };
  });

  const isOut = (v: (typeof all)[number]) => v.stock === 0;
  const isLow = (v: (typeof all)[number]) => v.stock > 0 && v.stock <= v.threshold;
  const counts = { all: all.length, low: all.filter(isLow).length, out: all.filter(isOut).length };

  const shown = all
    .filter((v) => (filter === "low" ? isLow(v) : filter === "out" ? isOut(v) : true))
    .filter((v) => !q || `${v.product} ${v.code} ${v.size}`.toLowerCase().includes(q))
    .sort((a, b) => a.product.localeCompare(b.product) || a.size.localeCompare(b.size, undefined, { numeric: true }));

  const tab = (f: Filter, label: string, n: number) => {
    const params = new URLSearchParams();
    if (f !== "all") params.set("filter", f);
    if (q) params.set("q", sp.q ?? "");
    const active = filter === f;
    return (
      <Link
        key={f}
        href={`/admin/inventory${params.size ? "?" + params : ""}`}
        aria-current={active ? "page" : undefined}
        className={`rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-forest-700 text-white" : "border border-line bg-white text-forest-900 hover:bg-sage-100"}`}
      >
        {label} ({n})
      </Link>
    );
  };

  const reasonLabel: Record<string, string> = {
    sale: "Sale",
    restock: "New stock",
    correction: "Correction",
    damage: "Damaged / expired",
    cancelled_order: "Cancelled order",
    refund: "Refund",
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-4xl font-semibold">Inventory</h1>
        <p className="mt-1 text-ink-soft">
          How many of each product you have left. Sales reduce the numbers automatically. Use this page when new stock arrives or a count is off.
        </p>
      </div>

      {sp.error && <p role="alert" className="rounded-xl border border-[#e7c3bb] bg-[#fbedea] px-4 py-3 text-sm text-[#7a2e1f]">{sp.error}</p>}
      {sp.ok && <p role="status" className="rounded-xl border border-sage-400 bg-sage-100 px-4 py-3 text-sm text-forest-900">{sp.ok}</p>}

      <div className="flex flex-wrap items-center gap-2">
        {tab("all", "All", counts.all)}
        {tab("low", "Running low", counts.low)}
        {tab("out", "Out of stock", counts.out)}
        <form className="ml-auto flex gap-2" role="search">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Search product or size" aria-label="Search inventory" className={`${inputCls} !w-56`} />
          <button type="submit" className={btnGhost}>Search</button>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e1e3d8] bg-white">
        {shown.length === 0 ? (
          <p className="p-8 text-center text-ink-soft">
            {all.length === 0 ? "No products yet. Add products first, then their stock shows up here." : "Nothing matches."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((v) => (
              <li key={v.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
                <div className="min-w-0 lg:w-[34%]">
                  <p className="truncate font-semibold text-forest-900">
                    {v.product} <span className="font-normal text-ink-soft">· {v.size}</span>
                  </p>
                  <p className="text-sm text-ink-soft">
                    {v.code}
                    {v.hidden && (v.code ? " · " : "") + "Hidden from shop"}
                  </p>
                </div>

                <div className="flex items-center gap-2 lg:w-[16%]">
                  <span className="text-2xl font-semibold tabular-nums text-forest-900">{v.stock}</span>
                  {isOut(v) && <span className="rounded-full bg-[#fbedea] px-2.5 py-1 text-xs font-semibold text-[#7a2e1f]">Out</span>}
                  {isLow(v) && <span className="rounded-full bg-[#fff7e6] px-2.5 py-1 text-xs font-semibold text-[#6b4e0f]">Low</span>}
                </div>

                <form action={adjustStock} className="flex flex-1 flex-wrap items-center gap-2">
                  <input type="hidden" name="variant_id" value={v.id} />
                  <input type="hidden" name="filter" value={filter === "all" ? "" : filter} />
                  <input type="hidden" name="q" value={sp.q ?? ""} />
                  <input
                    name="change"
                    type="number"
                    step="1"
                    required
                    inputMode="numeric"
                    placeholder="+10 or -3"
                    aria-label={`Change stock of ${v.product} ${v.size}`}
                    className={`${inputCls} !w-28`}
                  />
                  <select name="reason" aria-label="Reason" defaultValue="restock" className={`${inputCls} !w-44`}>
                    <option value="restock">New stock arrived</option>
                    <option value="correction">Count correction</option>
                    <option value="damage">Damaged / expired</option>
                  </select>
                  <input name="note" placeholder="Note (optional)" aria-label="Note" className={`${inputCls} !w-40 flex-1`} />
                  <button type="submit" className={btnPrimary}>Update</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <section className={`${cardCls} flex flex-col gap-3`}>
        <h2 className="text-2xl font-semibold">Recent changes</h2>
        {(moves ?? []).length === 0 ? (
          <p className="text-sm text-ink-soft">No stock changes yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {(moves ?? []).map((m) => {
              const pv = one(m.product_variants);
              const prod = pv ? one(pv.products) : null;
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                  <span className={`w-14 text-base font-semibold tabular-nums ${m.change > 0 ? "text-forest-700" : "text-[#8a2f1d]"}`}>
                    {m.change > 0 ? "+" : ""}
                    {m.change}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-forest-900">{prod?.name ?? "Deleted product"}</span>
                    <span className="text-ink-soft"> · {pv?.size_label ?? ""}</span>
                    <span className="block text-ink-soft">
                      {reasonLabel[m.reason] ?? m.reason}
                      {m.note ? ` — ${m.note}` : ""}
                    </span>
                  </span>
                  <time className="text-ink-soft" dateTime={m.created_at}>
                    {new Date(m.created_at).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" })}
                  </time>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

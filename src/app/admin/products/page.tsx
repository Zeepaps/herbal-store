import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { btnPrimary, btnGhost, inputCls } from "@/components/admin/ui";

export const metadata = { title: "Products | Admin" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; deleted?: string }>;
}) {
  const { q, deleted } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select(
      "id, code, name, is_active, categories(name), product_images(url, sort_order), product_variants(price_kobo, stock, low_stock_threshold)"
    )
    .order("created_at", { ascending: false });

  const term = (q ?? "").trim().replace(/[,%()]/g, " ");
  if (term) query = query.or(`name.ilike.%${term}%,code.ilike.%${term}%`);

  const { data: products } = await query;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold">Products</h1>
          <p className="mt-1 text-ink-soft">Add, edit or hide anything you sell.</p>
        </div>
        <Link href="/admin/products/new" className={btnPrimary}>+ Add product</Link>
      </div>

      {deleted && <p role="status" className="rounded-xl border border-sage-400 bg-sage-100 px-4 py-3 text-sm text-forest-900">Product deleted.</p>}

      <form className="flex max-w-xl gap-2" role="search">
        <input name="q" defaultValue={q ?? ""} placeholder="Search by name or code" aria-label="Search products" className={inputCls} />
        <button type="submit" className={btnGhost}>Search</button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-[#e1e3d8] bg-white">
        {(products ?? []).length === 0 ? (
          <p className="p-8 text-center text-ink-soft">
            {term ? "No products match that search." : "No products yet. Click “Add product” to create the first one."}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {(products ?? []).map((p) => {
              const prices = p.product_variants.map((v) => v.price_kobo);
              const totalStock = p.product_variants.reduce((n, v) => n + v.stock, 0);
              const out = p.product_variants.length > 0 && p.product_variants.every((v) => v.stock === 0);
              const low = !out && p.product_variants.some((v) => v.stock <= v.low_stock_threshold);
              const img = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
              const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
              return (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 p-4 hover:bg-[#f8f8f1]">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-sage-100 text-xs text-ink-soft">No photo</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-forest-900">{p.name}</span>
                      <span className="block truncate text-sm text-ink-soft">
                        {[p.code, cat?.name].filter(Boolean).join(" · ") || "Uncategorised"}
                      </span>
                    </span>
                    <span className="hidden text-right text-sm sm:block">
                      {prices.length ? (
                        <span className="block font-medium">
                          {Math.min(...prices) === Math.max(...prices)
                            ? formatNaira(prices[0])
                            : `${formatNaira(Math.min(...prices))} – ${formatNaira(Math.max(...prices))}`}
                        </span>
                      ) : (
                        <span className="block text-ink-soft">No sizes</span>
                      )}
                      <span className="block text-ink-soft">{totalStock} in stock</span>
                    </span>
                    <span className="flex flex-col items-end gap-1 text-xs font-semibold">
                      {!p.is_active && <span className="rounded-full bg-[#ececec] px-2.5 py-1 text-[#555]">Hidden</span>}
                      {out && <span className="rounded-full bg-[#fbedea] px-2.5 py-1 text-[#7a2e1f]">Out of stock</span>}
                      {low && <span className="rounded-full bg-[#fff7e6] px-2.5 py-1 text-[#6b4e0f]">Low stock</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

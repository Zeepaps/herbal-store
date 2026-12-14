import { createClient } from "@/lib/supabase/server";
import { addCategory, updateCategory, deleteCategory } from "./actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { inputCls, labelCls, btnPrimary, btnGhost, btnDanger, cardCls } from "@/components/admin/ui";

export const metadata = { title: "Categories | Admin" };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ok?: string }>;
}) {
  const { error, ok } = await searchParams;
  const supabase = await createClient();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, name, description, sort_order").order("sort_order").order("name"),
    supabase.from("products").select("category_id"),
  ]);

  const counts = new Map<string, number>();
  (products ?? []).forEach((p) => p.category_id && counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1));

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-4xl font-semibold">Categories</h1>
        <p className="mt-1 text-ink-soft">Groups shown in the shop menu and filters, like Cleansers or Serums.</p>
      </div>

      {error && <p role="alert" className="rounded-xl border border-[#e7c3bb] bg-[#fbedea] px-4 py-3 text-sm text-[#7a2e1f]">{error}</p>}
      {ok && <p role="status" className="rounded-xl border border-sage-400 bg-sage-100 px-4 py-3 text-sm text-forest-900">{ok}</p>}

      <form action={addCategory} className={`${cardCls} grid gap-4 sm:grid-cols-[1fr_2fr_auto] sm:items-end`}>
        <div>
          <label htmlFor="new-name" className={labelCls}>New category</label>
          <input id="new-name" name="name" required placeholder="e.g. Face masks" className={inputCls} />
        </div>
        <div>
          <label htmlFor="new-desc" className={labelCls}>Short description (optional)</label>
          <input id="new-desc" name="description" className={inputCls} />
        </div>
        <button type="submit" className={btnPrimary}>Add</button>
      </form>

      <div className="flex flex-col gap-3">
        {(categories ?? []).length === 0 && <p className="text-ink-soft">No categories yet.</p>}
        {(categories ?? []).map((c) => (
          <div key={c.id} className={cardCls}>
            <form action={updateCategory} className="grid gap-3 sm:grid-cols-[2fr_3fr_90px]">
              <input type="hidden" name="id" value={c.id} />
              <div>
                <label className={labelCls} htmlFor={`n-${c.id}`}>Name</label>
                <input id={`n-${c.id}`} name="name" defaultValue={c.name} required className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`d-${c.id}`}>Description</label>
                <input id={`d-${c.id}`} name="description" defaultValue={c.description ?? ""} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`o-${c.id}`}>Order</label>
                <input id={`o-${c.id}`} name="sort_order" type="number" defaultValue={c.sort_order} className={inputCls} />
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
                <button type="submit" className={btnGhost}>Save changes</button>
                <span className="text-sm text-ink-soft">{counts.get(c.id) ?? 0} products</span>
              </div>
            </form>
            <form action={deleteCategory} className="mt-3 border-t border-line pt-3">
              <input type="hidden" name="id" value={c.id} />
              <ConfirmButton message={`Delete "${c.name}"? Its products stay, but become uncategorised.`} className={btnDanger}>Delete category</ConfirmButton>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductForm, type ProductValues, type VariantRow } from "@/components/admin/ProductForm";
import { ImageManager } from "@/components/admin/ImageManager";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteProduct } from "../actions";
import { btnDanger, cardCls } from "@/components/admin/ui";

export const metadata = { title: "Edit product | Admin" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kobo = (k: number | null) => (k === null ? "" : String(k / 100));

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; created?: string; error?: string }>;
}) {
  const { id } = await params;
  const { saved, created, error } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: p }, { data: vs }, { data: imgs }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).maybeSingle(),
    supabase.from("product_variants").select("*").eq("product_id", id).order("sort_order"),
    supabase.from("product_images").select("id, url, sort_order").eq("product_id", id).order("sort_order"),
    supabase.from("categories").select("id, name").order("sort_order").order("name"),
  ]);
  if (!p) notFound();

  const values: ProductValues = {
    id: p.id,
    code: p.code ?? "",
    name: p.name,
    category_id: p.category_id ?? "",
    short_description: p.short_description ?? "",
    full_description: p.full_description ?? "",
    skin_types: (p.skin_types ?? []).join(", "),
    skin_concerns: (p.skin_concerns ?? []).join(", "),
    key_ingredients: (p.key_ingredients ?? []).join(", "),
    full_ingredients: p.full_ingredients ?? "",
    how_to_use: p.how_to_use ?? "",
    when_to_use: p.when_to_use ?? "",
    warnings: p.warnings ?? "",
    shelf_life: p.shelf_life ?? "",
    nafdac_number: p.nafdac_number ?? "",
    keywords: p.keywords ?? "",
    is_featured: p.is_featured,
    is_new: p.is_new,
    is_active: p.is_active,
  };
  const variants: VariantRow[] = (vs ?? []).map((v) => ({
    id: v.id,
    size_label: v.size_label,
    price: kobo(v.price_kobo),
    sale_price: kobo(v.sale_price_kobo),
    stock: String(v.stock),
    low_stock_threshold: String(v.low_stock_threshold),
  }));

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <Link href="/admin/products" className="text-sm text-ink-soft hover:text-forest-900">← All products</Link>
        <h1 className="mt-1 text-4xl font-semibold">{p.name}</h1>
      </div>

      {created && (
        <p role="status" className="rounded-xl border border-sage-400 bg-sage-100 px-4 py-3 text-sm text-forest-900">
          Product created. Now add its photos below.
        </p>
      )}
      {saved && !created && (
        <p role="status" className="rounded-xl border border-sage-400 bg-sage-100 px-4 py-3 text-sm text-forest-900">Changes saved.</p>
      )}
      {error && <p role="alert" className="rounded-xl border border-[#e7c3bb] bg-[#fbedea] px-4 py-3 text-sm text-[#7a2e1f]">{error}</p>}

      <ImageManager productId={p.id} images={imgs ?? []} />

      {/* key = saved data, so the form reloads with fresh size IDs after every save */}
      <ProductForm key={JSON.stringify([values, variants])} product={values} variants={variants} categories={categories ?? []} />

      <section className={`${cardCls} flex flex-col gap-3`}>
        <h2 className="text-2xl font-semibold">Delete this product</h2>
        <p className="text-sm text-ink-soft">
          This removes the product, its sizes and photos for good. Past orders keep their record. To just take it off the shop, untick
          &ldquo;Show in the shop&rdquo; above instead.
        </p>
        <form action={deleteProduct}>
          <input type="hidden" name="id" value={p.id} />
          <ConfirmButton message={`Permanently delete "${p.name}"?`} className={btnDanger}>Delete product</ConfirmButton>
        </form>
      </section>
    </div>
  );
}

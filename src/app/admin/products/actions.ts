"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { nairaToKobo } from "@/lib/money";

export type ProductFormState = { error?: string } | undefined;

type VariantInput = {
  id?: string;
  size_label: string;
  price: string;
  sale_price: string;
  stock: string;
  low_stock_threshold: string;
};

const list = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim() || null;

export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give the product a name." };

  // ---- sizes / prices / stock ----
  let raw: VariantInput[] = [];
  try {
    raw = JSON.parse(String(formData.get("variants") ?? "[]"));
  } catch {
    return { error: "Something went wrong reading the sizes. Please try again." };
  }
  if (raw.length === 0) return { error: "Add at least one size with a price (for example 50ml)." };

  const variants = [];
  const seen = new Set<string>();
  for (const [i, v] of raw.entries()) {
    const label = String(v.size_label ?? "").trim();
    const price = Number(v.price);
    const sale = String(v.sale_price ?? "").trim() === "" ? null : Number(v.sale_price);
    const stock = Number(v.stock === "" ? 0 : v.stock);
    const threshold = Number(v.low_stock_threshold === "" ? 5 : v.low_stock_threshold);
    const row = `Size ${i + 1}`;
    if (!label) return { error: `${row}: type the size, for example 50ml.` };
    if (seen.has(label.toLowerCase())) return { error: `The size "${label}" appears twice.` };
    seen.add(label.toLowerCase());
    if (!Number.isFinite(price) || price <= 0) return { error: `${row} (${label}): enter a price above zero.` };
    if (sale !== null && (!Number.isFinite(sale) || sale <= 0 || sale >= price))
      return { error: `${row} (${label}): the sale price must be lower than the normal price.` };
    if (!Number.isInteger(stock) || stock < 0) return { error: `${row} (${label}): stock must be a whole number, 0 or more.` };
    if (!Number.isInteger(threshold) || threshold < 0) return { error: `${row} (${label}): low-stock alert must be a whole number.` };
    variants.push({
      id: v.id || null,
      size_label: label,
      price_kobo: nairaToKobo(price),
      sale_price_kobo: sale === null ? null : nairaToKobo(sale),
      stock,
      low_stock_threshold: threshold,
      sort_order: i,
    });
  }

  // ---- product row ----
  const fields = {
    code: text(formData.get("code")),
    name,
    category_id: text(formData.get("category_id")),
    short_description: text(formData.get("short_description")),
    full_description: text(formData.get("full_description")),
    skin_types: list(formData.get("skin_types")),
    skin_concerns: list(formData.get("skin_concerns")),
    key_ingredients: list(formData.get("key_ingredients")),
    full_ingredients: text(formData.get("full_ingredients")),
    how_to_use: text(formData.get("how_to_use")),
    when_to_use: text(formData.get("when_to_use")),
    warnings: text(formData.get("warnings")),
    shelf_life: text(formData.get("shelf_life")),
    nafdac_number: text(formData.get("nafdac_number")),
    keywords: text(formData.get("keywords")),
    is_featured: formData.get("is_featured") === "on",
    is_new: formData.get("is_new") === "on",
    is_active: formData.get("is_active") === "on",
  };

  let productId = id;
  if (id) {
    const { error } = await supabase.from("products").update(fields).eq("id", id);
    if (error) return { error: friendly(error) };
  } else {
    const base = slugify(name) || "product";
    let slug = base;
    for (let n = 2; n < 50; n++) {
      const { data } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
      if (!data) break;
      slug = `${base}-${n}`;
    }
    const { data, error } = await supabase.from("products").insert({ ...fields, slug }).select("id").single();
    if (error || !data) return { error: friendly(error) };
    productId = data.id;
  }

  // ---- sync sizes ----
  const { data: existing } = await supabase
    .from("product_variants")
    .select("id, stock")
    .eq("product_id", productId!);
  const existingMap = new Map((existing ?? []).map((e) => [e.id, e.stock]));
  const keepIds = new Set(variants.filter((v) => v.id).map((v) => v.id as string));

  for (const e of existing ?? []) {
    if (!keepIds.has(e.id)) await supabase.from("product_variants").delete().eq("id", e.id);
  }

  for (const v of variants) {
    const common = {
      size_label: v.size_label,
      price_kobo: v.price_kobo,
      sale_price_kobo: v.sale_price_kobo,
      low_stock_threshold: v.low_stock_threshold,
      sort_order: v.sort_order,
    };
    if (v.id && existingMap.has(v.id)) {
      // sale price must be cleared before a lower price is saved, so do it in one update
      const { error } = await supabase.from("product_variants").update(common).eq("id", v.id);
      if (error) return { error: friendly(error) };
      const delta = v.stock - (existingMap.get(v.id) ?? 0);
      if (delta !== 0) {
        const { error: e2 } = await supabase.rpc("adjust_stock", {
          p_variant: v.id,
          p_change: delta,
          p_reason: delta > 0 ? "restock" : "correction",
          p_note: "Edited on product page",
        });
        if (e2) return { error: e2.message };
      }
    } else {
      const { data, error } = await supabase
        .from("product_variants")
        .insert({ ...common, product_id: productId!, stock: 0 })
        .select("id")
        .single();
      if (error || !data) return { error: friendly(error) };
      if (v.stock > 0) {
        const { error: e2 } = await supabase.rpc("adjust_stock", {
          p_variant: data.id,
          p_change: v.stock,
          p_reason: "restock",
          p_note: "Opening stock",
        });
        if (e2) return { error: e2.message };
      }
    }
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin");
  redirect(`/admin/products/${productId}?${id ? "saved" : "created"}=${Date.now()}`);
}

function friendly(error: { code?: string; message: string } | null): string {
  if (!error) return "Could not save. Please try again.";
  if (error.code === "23505") return "Another product already uses that product code or name.";
  return error.message;
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();

  // Remove the photo files too, so storage doesn't fill up with orphans.
  const { data: files } = await supabase.storage.from("product-images").list(id);
  if (files?.length) {
    await supabase.storage.from("product-images").remove(files.map((f) => `${id}/${f.name}`));
  }
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) redirect(`/admin/products/${id}?error=${encodeURIComponent(error.message)}`);

  revalidatePath("/admin/products");
  revalidatePath("/admin");
  redirect("/admin/products?deleted=1");
}

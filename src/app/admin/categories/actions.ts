"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";

function back(params: Record<string, string>): never {
  redirect("/admin/categories?" + new URLSearchParams(params).toString());
}

export async function addCategory(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) back({ error: "Type a category name." });

  const supabase = await createClient();
  const { count } = await supabase.from("categories").select("*", { count: "exact", head: true });
  const { error } = await supabase.from("categories").insert({
    name,
    slug: slugify(name),
    description: String(formData.get("description") ?? "").trim() || null,
    sort_order: (count ?? 0) + 1,
  });
  if (error) back({ error: error.code === "23505" ? "A category with that name already exists." : error.message });

  revalidatePath("/admin/categories");
  back({ ok: "Category added." });
}

export async function updateCategory(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!id || !name) back({ error: "A category needs a name." });

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({
      name,
      description: String(formData.get("description") ?? "").trim() || null,
      sort_order: Number.parseInt(String(formData.get("sort_order") ?? "0"), 10) || 0,
    })
    .eq("id", id);
  if (error) back({ error: error.message });

  revalidatePath("/admin/categories");
  back({ ok: "Category saved." });
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  // Products in this category are kept; they just become "uncategorised".
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) back({ error: error.message });

  revalidatePath("/admin/categories");
  back({ ok: "Category deleted. Its products are now uncategorised." });
}

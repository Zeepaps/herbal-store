"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const REASONS = ["restock", "correction", "damage"] as const;

export async function adjustStock(formData: FormData) {
  await requireAdmin();

  const keep = new URLSearchParams();
  const filter = String(formData.get("filter") ?? "");
  const q = String(formData.get("q") ?? "");
  if (filter) keep.set("filter", filter);
  if (q) keep.set("q", q);
  const back = (extra: Record<string, string>): never => {
    for (const [k, v] of Object.entries(extra)) keep.set(k, v);
    redirect("/admin/inventory?" + keep.toString());
  };

  const variantId = String(formData.get("variant_id") ?? "");
  const change = Number(formData.get("change"));
  const reason = String(formData.get("reason") ?? "") as (typeof REASONS)[number];
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!variantId) back({ error: "Something went wrong. Please try again." });
  if (!Number.isInteger(change) || change === 0) back({ error: "Enter a whole number, like 10 to add or -3 to remove." });
  if (!REASONS.includes(reason)) back({ error: "Pick a reason." });
  if (reason === "restock" && change < 0) back({ error: "New stock must be a positive number. Use “Correction” or “Damaged” to remove items." });
  if (reason === "damage" && change > 0) back({ error: "Damaged or expired items must be a negative number, like -2." });

  const supabase = await createClient();
  const { data: newStock, error } = await supabase.rpc("adjust_stock", {
    p_variant: variantId,
    p_change: change,
    p_reason: reason,
    p_note: note,
  });
  if (error) {
    back({ error: error.message.includes("insufficient") ? "You can't remove more than what is in stock." : error.message });
  }

  revalidatePath("/admin/inventory");
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  back({ ok: `Stock updated. ${newStock} now in stock.` });
}

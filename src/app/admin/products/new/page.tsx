import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProductForm, type ProductValues } from "@/components/admin/ProductForm";

export const metadata = { title: "Add product | Admin" };

const blank: ProductValues = {
  code: "", name: "", category_id: "", short_description: "", full_description: "",
  skin_types: "", skin_concerns: "", key_ingredients: "", full_ingredients: "",
  how_to_use: "", when_to_use: "", warnings: "", shelf_life: "", nafdac_number: "", keywords: "",
  is_featured: false, is_new: true, is_active: true,
};

export default async function NewProductPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("id, name").order("sort_order").order("name");

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <Link href="/admin/products" className="text-sm text-ink-soft hover:text-forest-900">← All products</Link>
        <h1 className="mt-1 text-4xl font-semibold">Add product</h1>
      </div>
      <ProductForm product={blank} variants={[]} categories={categories ?? []} />
    </div>
  );
}

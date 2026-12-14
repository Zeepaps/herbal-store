"use client";

import Link from "next/link";
import { useActionState, useState, startTransition } from "react";
import { saveProduct, type ProductFormState } from "@/app/admin/products/actions";
import { inputCls, labelCls, hintCls, btnPrimary, btnGhost, btnDanger, cardCls } from "./ui";

export type VariantRow = {
  id?: string;
  size_label: string;
  price: string; // naira
  sale_price: string; // naira
  stock: string;
  low_stock_threshold: string;
};

export type ProductValues = {
  id?: string;
  code: string;
  name: string;
  category_id: string;
  short_description: string;
  full_description: string;
  skin_types: string;
  skin_concerns: string;
  key_ingredients: string;
  full_ingredients: string;
  how_to_use: string;
  when_to_use: string;
  warnings: string;
  shelf_life: string;
  nafdac_number: string;
  keywords: string;
  is_featured: boolean;
  is_new: boolean;
  is_active: boolean;
};

const blankVariant = (): VariantRow => ({ size_label: "", price: "", sale_price: "", stock: "0", low_stock_threshold: "5" });

export function ProductForm({
  product,
  variants: initialVariants,
  categories,
}: {
  product: ProductValues;
  variants: VariantRow[];
  categories: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState<ProductFormState, FormData>(saveProduct, undefined);
  const [variants, setVariants] = useState<VariantRow[]>(initialVariants.length ? initialVariants : [blankVariant()]);
  const isEdit = Boolean(product.id);

  function setV(i: number, patch: Partial<VariantRow>) {
    setVariants((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  // Submitting through startTransition (instead of action={...}) stops React from wiping
  // the form when there is an error, so nothing she typed is lost.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("variants", JSON.stringify(variants));
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      {product.id && <input type="hidden" name="id" value={product.id} />}

      {state?.error && (
        <p role="alert" className="rounded-xl border border-[#e7c3bb] bg-[#fbedea] px-4 py-3 text-sm text-[#7a2e1f]">
          {state.error}
        </p>
      )}

      <section className={`${cardCls} grid gap-4 sm:grid-cols-2`}>
        <h2 className="text-2xl font-semibold sm:col-span-2">Basics</h2>
        <div className="sm:col-span-2">
          <label htmlFor="name" className={labelCls}>Product name *</label>
          <input id="name" name="name" required defaultValue={product.name} className={inputCls} />
        </div>
        <div>
          <label htmlFor="category_id" className={labelCls}>Category</label>
          <select id="category_id" name="category_id" defaultValue={product.category_id} className={inputCls}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="code" className={labelCls}>Product code</label>
          <input id="code" name="code" defaultValue={product.code} placeholder="P001" className={inputCls} />
          <p className={hintCls}>Optional. Your own reference, like on the spreadsheet.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="short_description" className={labelCls}>Short description</label>
          <input id="short_description" name="short_description" defaultValue={product.short_description} className={inputCls} />
          <p className={hintCls}>One line shown on the product card in the shop.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="full_description" className={labelCls}>Full description</label>
          <textarea id="full_description" name="full_description" rows={4} defaultValue={product.full_description} className={inputCls} />
        </div>
      </section>

      <section className={`${cardCls} flex flex-col gap-4`}>
        <div>
          <h2 className="text-2xl font-semibold">Sizes, prices and stock</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Each size is sold and counted separately. Prices are in naira. Stock goes down automatically when someone pays.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {variants.map((v, i) => (
            <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-[#fbfaf5] p-4 lg:grid-cols-[1.2fr_1fr_1fr_0.8fr_0.8fr_auto] lg:items-end">
              <div>
                <label className={labelCls} htmlFor={`size-${i}`}>Size</label>
                <input id={`size-${i}`} value={v.size_label} onChange={(e) => setV(i, { size_label: e.target.value })} placeholder="50ml" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`price-${i}`}>Price (₦)</label>
                <input id={`price-${i}`} type="number" min="0" step="any" inputMode="decimal" value={v.price} onChange={(e) => setV(i, { price: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`sale-${i}`}>Sale price (₦)</label>
                <input id={`sale-${i}`} type="number" min="0" step="any" inputMode="decimal" value={v.sale_price} onChange={(e) => setV(i, { sale_price: e.target.value })} placeholder="optional" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`stock-${i}`}>In stock</label>
                <input id={`stock-${i}`} type="number" min="0" step="1" inputMode="numeric" value={v.stock} onChange={(e) => setV(i, { stock: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor={`low-${i}`}>Low-stock alert</label>
                <input id={`low-${i}`} type="number" min="0" step="1" inputMode="numeric" value={v.low_stock_threshold} onChange={(e) => setV(i, { low_stock_threshold: e.target.value })} className={inputCls} />
              </div>
              <button
                type="button"
                className={btnDanger}
                disabled={variants.length === 1}
                onClick={() => setVariants((rows) => rows.filter((_, idx) => idx !== i))}
                aria-label={`Remove size ${i + 1}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <div>
          <button type="button" className={btnGhost} onClick={() => setVariants((rows) => [...rows, blankVariant()])}>
            + Add another size
          </button>
        </div>
        <p className={hintCls}>
          &ldquo;Low-stock alert&rdquo; is the number at or below which this size is flagged as running low on the dashboard.
        </p>
      </section>

      <section className={`${cardCls} grid gap-4 sm:grid-cols-2`}>
        <h2 className="text-2xl font-semibold sm:col-span-2">Skincare details</h2>
        <div>
          <label htmlFor="skin_types" className={labelCls}>Skin types</label>
          <input id="skin_types" name="skin_types" defaultValue={product.skin_types} placeholder="Oily, Dry, Sensitive" className={inputCls} />
          <p className={hintCls}>Separate with commas. Used for shop filters.</p>
        </div>
        <div>
          <label htmlFor="skin_concerns" className={labelCls}>Skin concerns</label>
          <input id="skin_concerns" name="skin_concerns" defaultValue={product.skin_concerns} placeholder="Acne, Dark spots" className={inputCls} />
          <p className={hintCls}>Separate with commas.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="key_ingredients" className={labelCls}>Key ingredients</label>
          <input id="key_ingredients" name="key_ingredients" defaultValue={product.key_ingredients} placeholder="Aloe vera, Shea butter" className={inputCls} />
          <p className={hintCls}>Separate with commas. Shown as highlights on the product page.</p>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="full_ingredients" className={labelCls}>Full ingredients list</label>
          <textarea id="full_ingredients" name="full_ingredients" rows={3} defaultValue={product.full_ingredients} className={inputCls} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="how_to_use" className={labelCls}>How to use</label>
          <textarea id="how_to_use" name="how_to_use" rows={3} defaultValue={product.how_to_use} className={inputCls} />
        </div>
        <div>
          <label htmlFor="when_to_use" className={labelCls}>When to use</label>
          <select id="when_to_use" name="when_to_use" defaultValue={product.when_to_use} className={inputCls}>
            <option value="">Not specified</option>
            <option>Morning</option>
            <option>Night</option>
            <option>Morning &amp; Night</option>
          </select>
        </div>
        <div>
          <label htmlFor="shelf_life" className={labelCls}>Shelf life</label>
          <input id="shelf_life" name="shelf_life" defaultValue={product.shelf_life} placeholder="12 months" className={inputCls} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="warnings" className={labelCls}>Warnings</label>
          <textarea id="warnings" name="warnings" rows={2} defaultValue={product.warnings} className={inputCls} />
        </div>
        <div>
          <label htmlFor="nafdac_number" className={labelCls}>NAFDAC number</label>
          <input id="nafdac_number" name="nafdac_number" defaultValue={product.nafdac_number} className={inputCls} />
        </div>
        <div>
          <label htmlFor="keywords" className={labelCls}>Search keywords</label>
          <input id="keywords" name="keywords" defaultValue={product.keywords} className={inputCls} />
          <p className={hintCls}>Extra words that help customers find it in search.</p>
        </div>
      </section>

      <section className={`${cardCls} flex flex-col gap-3`}>
        <h2 className="text-2xl font-semibold">Visibility</h2>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" name="is_active" defaultChecked={product.is_active} className="size-4 accent-[#2f5233]" />
          Show in the shop <span className="text-sm text-ink-soft">(untick to hide it without deleting)</span>
        </label>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" name="is_featured" defaultChecked={product.is_featured} className="size-4 accent-[#2f5233]" />
          Feature on the home page
        </label>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" name="is_new" defaultChecked={product.is_new} className="size-4 accent-[#2f5233]" />
          Mark as &ldquo;New&rdquo;
        </label>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : isEdit ? "Save changes" : "Create product"}
        </button>
        <Link href="/admin/products" className={btnGhost}>Cancel</Link>
        {!isEdit && <span className="text-sm text-ink-soft">You can add photos right after saving.</span>}
      </div>
    </form>
  );
}

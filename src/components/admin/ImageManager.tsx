"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { btnGhost, btnDanger, cardCls } from "./ui";

type Img = { id: string; url: string; sort_order: number };

const BUCKET = "product-images";

// Shrinks big phone photos to max 1600px and converts to WebP before upload,
// so the free 1GB storage lasts and pages load fast.
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/webp", 0.85));
  if (!blob) throw new Error("Could not process that image.");
  return blob;
}

export function ImageManager({ productId, images }: { productId: string; images: Img[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      let next = sorted.length ? Math.max(...sorted.map((i) => i.sort_order)) + 1 : 0;
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" is not an image.`);
        const blob = await compress(file);
        const path = `${productId}/${crypto.randomUUID()}.webp`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/webp" });
        if (upErr) throw new Error(upErr.message);
        const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
        const { error: rowErr } = await supabase.from("product_images").insert({ product_id: productId, url: data.publicUrl, sort_order: next++ });
        if (rowErr) throw new Error(rowErr.message);
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove(img: Img) {
    if (!window.confirm("Delete this photo?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const marker = `/${BUCKET}/`;
    const path = img.url.includes(marker) ? img.url.split(marker)[1] : null;
    if (path) await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)]);
    const { error: e } = await supabase.from("product_images").delete().eq("id", img.id);
    if (e) setError(e.message);
    setBusy(false);
    router.refresh();
  }

  async function makeMain(img: Img) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const order = [img, ...sorted.filter((i) => i.id !== img.id)];
    const results = await Promise.all(order.map((o, idx) => supabase.from("product_images").update({ sort_order: idx }).eq("id", o.id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) setError(failed.error.message);
    setBusy(false);
    router.refresh();
  }

  return (
    <section className={`${cardCls} flex flex-col gap-4`}>
      <div>
        <h2 className="text-2xl font-semibold">Photos</h2>
        <p className="mt-1 text-sm text-ink-soft">The first photo is the main one shown in the shop. Photos upload straight away.</p>
      </div>

      {error && <p role="alert" className="rounded-xl border border-[#e7c3bb] bg-[#fbedea] px-4 py-3 text-sm text-[#7a2e1f]">{error}</p>}

      {sorted.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {sorted.map((img, idx) => (
            <li key={img.id} className="flex flex-col gap-2 rounded-xl border border-line bg-[#fbfaf5] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={`Product photo ${idx + 1}`} className="aspect-square w-full rounded-lg object-cover" />
              <div className="flex flex-wrap gap-2">
                {idx === 0 ? (
                  <span className="rounded-full bg-sage-200 px-3 py-1 text-xs font-semibold text-forest-900">Main photo</span>
                ) : (
                  <button type="button" disabled={busy} onClick={() => makeMain(img)} className={`${btnGhost} !px-3 !py-1 text-xs`}>
                    Make main
                  </button>
                )}
                <button type="button" disabled={busy} onClick={() => remove(img)} className={`${btnDanger} !px-3 !py-1 text-xs`}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden id="photo-input" onChange={(e) => upload(e.target.files)} />
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={btnGhost}>
          {busy ? "Working…" : sorted.length ? "+ Add more photos" : "+ Upload photos"}
        </button>
      </div>
    </section>
  );
}

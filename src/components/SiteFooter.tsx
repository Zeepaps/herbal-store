import Link from "next/link";

// The year is computed once and cached, which Next.js requires for time-based values.
async function Year() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="bg-forest-950 text-[#c9d6bd]">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-6 py-14 text-[15px] sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <span className="font-serif text-3xl font-bold text-white">[Brand Name]</span>
          <p className="leading-relaxed">Pure, plant-based skincare made in Nigeria.</p>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Shop</span>
          <Link href="/shop?category=face">Face</Link>
          <Link href="/shop?category=body">Body</Link>
          <Link href="/shop?featured=1">Bestsellers</Link>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Help</span>
          <Link href="/delivery">Delivery</Link>
          <Link href="/returns">Returns</Link>
          <Link href="/account/orders">Track my order</Link>
        </div>
        <div className="flex flex-col gap-2.5">
          <span className="font-semibold text-white">Contact</span>
          <span>[Phone] · [WhatsApp]</span>
          <span>[Email]</span>
          <span>[Instagram] · [TikTok]</span>
        </div>
      </div>
      <div className="mx-auto max-w-[1200px] border-t border-[#2e4433] px-6 py-5 text-[13px] text-[#9fb091]">
        © <Year /> [Brand Name]. All rights reserved.
      </div>
    </footer>
  );
}

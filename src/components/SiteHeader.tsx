import Link from "next/link";

const nav = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?category=face", label: "Face" },
  { href: "/shop?category=body", label: "Body" },
  { href: "/shop?featured=1", label: "Bestsellers" },
  { href: "/about", label: "Our story" },
];

export function SiteHeader() {
  return (
    <>
      <div className="bg-forest-900 px-4 py-2.5 text-center text-sm text-sage-100">
        Free delivery in Lagos on orders above ₦[AMOUNT] · Pure, plant-based skincare
      </div>
      <header className="border-b border-line bg-cream">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5 text-forest-900">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2F5233" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15" />
              <path d="M5 19c3-4 6-7 10-9" />
            </svg>
            <span className="font-serif text-3xl font-bold tracking-wide">[Brand Name]</span>
          </Link>
          <nav aria-label="Main" className="flex flex-wrap gap-7 text-[15px] font-medium text-forest-700">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="hover:text-forest-900">
                {n.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/cart"
            aria-label="Cart"
            className="flex h-11 items-center gap-2 rounded-full bg-forest-700 px-5 text-sm font-semibold text-white hover:bg-forest-900"
          >
            Cart
          </Link>
        </div>
      </header>
    </>
  );
}

import Link from "next/link";

export default function Home() {
  return (
    <>
      <section className="bg-sage-100">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-6 py-[72px]">
          <div className="flex min-w-[320px] flex-1 flex-col gap-6">
            <p className="text-sm font-semibold uppercase tracking-[2px] text-forest-700">Rooted in nature</p>
            <h1 className="text-5xl font-semibold leading-[1.02] md:text-7xl">
              Skincare grown from the garden, not the lab.
            </h1>
            <p className="max-w-[480px] text-lg leading-relaxed text-ink-soft">
              Herbal formulas made with plant oils, butters and botanicals to calm, nourish and bring out your natural glow.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/shop" className="rounded-full bg-forest-700 px-8 py-4 font-semibold text-white hover:bg-forest-900">
                Shop the collection
              </Link>
              <Link href="/shop?featured=1" className="rounded-full border-[1.5px] border-forest-700 px-8 py-4 font-semibold text-forest-700 hover:bg-white/50">
                Find your routine
              </Link>
            </div>
          </div>
          <div className="flex h-[480px] min-w-[320px] flex-1 items-center justify-center rounded-t-[240px] rounded-b-3xl bg-sage-400 text-[15px] font-medium text-forest-900">
            [Hero photo: products among leaves and greenery]
          </div>
        </div>
      </section>

      <section className="border-b border-line">
        <div className="mx-auto grid max-w-[1200px] gap-6 px-6 py-7 text-[15px] font-medium text-forest-700 sm:grid-cols-2 lg:grid-cols-4">
          <span>Plant-based ingredients</span>
          <span>NAFDAC registered</span>
          <span>Fast delivery nationwide</span>
          <span>Secure payment by Paystack</span>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 py-20">
        <p className="text-ink-soft">
          Build in progress: categories, bestsellers and the rest of the home page are wired up in the next steps, once products are loaded from the database.
        </p>
      </section>
    </>
  );
}

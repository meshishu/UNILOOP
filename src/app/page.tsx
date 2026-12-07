import Link from "next/link";
import { ShieldCheck, MessageCircle, Handshake } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import CategoryGrid from "@/components/CategoryGrid";
import ProductCard from "@/components/ProductCard";
import { assetUrl } from "@/lib/api";
import { getFeaturedProducts, getRecentProducts, getWishlistIds, getAdsFeed } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, recent, saved, ads] = await Promise.all([getFeaturedProducts(8), getRecentProducts(8), getWishlistIds(), getAdsFeed().catch(() => [])]);
  const savedSet = new Set(saved);
  const heroImgs = featured.slice(0, 3).map(p => assetUrl(p.images[0]));

  return (
    <div>
      <section className="border-b border-black/5 bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-2 md:items-center md:px-6 md:py-20">
          <div>
            <span className="inline-block rounded-full bg-paper px-3 py-1 text-xs font-medium text-navy">Buy. Sell. Connect. Around your campus.</span>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.1] text-ink md:text-5xl">Everything you need.<br />Around your campus.</h1>
            <p className="mt-4 max-w-md text-ink/60">Buy smarter. Sell faster. Connect with students and people near you — from textbooks to bicycles to that spare hostel fridge.</p>
            <div className="mt-6"><SearchBar /></div>
            <div className="mt-5 flex gap-3">
              <Link href="/explore" className="rounded-full border border-black/10 px-5 py-2.5 text-sm font-medium text-ink hover:border-navy/40">Explore products</Link>
              <Link href="/sell" className="rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-dark">Sell something</Link>
            </div>
          </div>
          {heroImgs.length === 3 && (
            <div className="relative hidden md:block">
              <div className="grid grid-cols-2 gap-4">
                <img src={heroImgs[0]} className="col-span-2 h-40 w-full -rotate-1 rounded-card object-cover shadow-md" alt="" />
                <img src={heroImgs[1]} className="h-36 w-full rotate-2 rounded-card object-cover shadow-md" alt="" />
                <img src={heroImgs[2]} className="h-36 w-full -rotate-2 rounded-card object-cover shadow-md" alt="" />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <section>
          <h2 className="font-display text-2xl font-semibold text-ink">Popular categories</h2>
          <div className="mt-5"><CategoryGrid /></div>
        </section>

        {ads.length > 0 && (
          <section className="mt-10 grid gap-4 md:grid-cols-3">
            {ads.slice(0, 3).map(ad => (
              <Link key={ad.id} href={ad.destination} className="relative block h-28 overflow-hidden rounded-card">
                <img src={assetUrl(ad.image)} alt="" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/70 to-transparent p-3 text-sm font-medium text-white">{ad.title}</span>
              </Link>
            ))}
          </section>
        )}

        <section className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-ink">Featured listings</h2>
            <Link href="/explore?featured=true" className="text-sm font-medium text-navy">See all</Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {featured.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}
          </div>
        </section>

        <section className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-ink">Fresh listings</h2>
            <Link href="/explore?sort=newest" className="text-sm font-medium text-navy">See all</Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {recent.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}
          </div>
        </section>

        <section className="mt-16 grid gap-6 rounded-card border border-black/5 bg-white p-8 md:grid-cols-3">
          <div><ShieldCheck className="text-navy" /><h3 className="mt-3 font-medium text-ink">Verified students</h3><p className="mt-1 text-sm text-ink/60">University ID verification means you know who you&apos;re dealing with.</p></div>
          <div><MessageCircle className="text-navy" /><h3 className="mt-3 font-medium text-ink">Chat before you buy</h3><p className="mt-1 text-sm text-ink/60">Message sellers directly, ask questions, and negotiate safely in-app.</p></div>
          <div><Handshake className="text-navy" /><h3 className="mt-3 font-medium text-ink">Fair offers</h3><p className="mt-1 text-sm text-ink/60">Make an offer, counter, or accept — no awkward haggling in DMs.</p></div>
        </section>
      </div>
    </div>
  );
}

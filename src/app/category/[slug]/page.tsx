import ProductCard from "@/components/ProductCard";
import { EmptyState } from "@/components/Notice";
import { getCategories, getProductsByCategory, getWishlistIds } from "@/lib/server-api";
import { notFound } from "next/navigation";

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const [categories, items, saved] = await Promise.all([getCategories(), getProductsByCategory(params.slug), getWishlistIds()]);
  const category = categories.find(c => c.slug === params.slug);
  if (!category) notFound();
  const savedSet = new Set(saved);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">{category.name}</h1>
      <p className="mt-1 text-sm text-ink/50">{items.length} active listings</p>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {items.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}
      </div>
      {items.length === 0 && <div className="mt-6"><EmptyState title="Nothing listed here yet" body="Be the first to sell in this category." /></div>}
    </div>
  );
}

import ProductCard from "@/components/ProductCard";
import { EmptyState } from "@/components/Notice";
import { getMyWishlist } from "@/lib/server-api";

export default async function WishlistPage() {
  const items = await getMyWishlist();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Your wishlist</h1>
      <p className="mt-1 text-sm text-ink/50">{items.length} items saved</p>
      {items.length === 0 ? <div className="mt-8"><EmptyState title="Nothing saved yet" body="Tap the heart on any listing to save it here." /></div> : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map(p => (
            <div key={p.id}>
              <ProductCard product={p} saved />
              {p.priceDropped && <p className="mt-1.5 text-xs font-medium text-verified">Price dropped from ₹{p.priceAtAdd?.toLocaleString("en-IN")}</p>}
              {p.unavailable && <p className="mt-1.5 text-xs font-medium text-danger">No longer available</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

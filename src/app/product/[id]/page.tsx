import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Star, Eye } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import ProductActions from "@/components/ProductActions";
import Avatar from "@/components/Avatar";
import { assetUrl } from "@/lib/api";
import { getProduct, getUserProfile, getSimilarProducts, getSellerListings, getWishlistIds, getMe } from "@/lib/server-api";

const conditionLabel: Record<string, string> = { "new": "New", "like-new": "Used — Like New", "good": "Used — Good", "fair": "Used — Fair", "used": "Used" };

export default async function ProductDetailsPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id);
  if (!product) notFound();
  const [seller, similar, more, saved, me] = await Promise.all([
    getUserProfile(product.sellerId), getSimilarProducts(product.id), getSellerListings(product.sellerId), getWishlistIds(), getMe().catch(() => null),
  ]);
  const savedSet = new Set(saved);
  const discount = product.originalPrice ? Math.round(100 - (product.price / product.originalPrice) * 100) : null;
  const moreFromSeller = more.filter(p => p.id !== product.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <div className="aspect-[4/3] overflow-hidden rounded-card bg-white"><img src={assetUrl(product.images[0])} alt={product.title} className="h-full w-full object-cover" /></div>
          {product.images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto">{product.images.map((img, i) => <img key={i} src={assetUrl(img)} className="h-20 w-20 shrink-0 rounded-lg object-cover" alt="" />)}</div>}
          <div className="mt-8">
            <h2 className="font-display text-xl font-semibold text-ink">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/70">{product.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-ink/40">Category</dt><dd className="capitalize text-ink">{product.category.replace("-", " ")}</dd></div>
              {product.brand && <div><dt className="text-ink/40">Brand</dt><dd className="text-ink">{product.brand}</dd></div>}
              <div><dt className="text-ink/40">Listed</dt><dd className="text-ink">{new Date(product.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
              <div><dt className="text-ink/40">Negotiable</dt><dd className="text-ink">{product.negotiable ? "Yes" : "No"}</dd></div>
            </dl>
          </div>
        </div>

        <div>
          <div className="flex gap-2">
            {product.featured && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-ink">Featured</span>}
            {product.status !== "active" && <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-semibold capitalize text-white">{product.status}</span>}
          </div>
          <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">{product.title}</h1>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="font-display text-3xl font-semibold text-ink">₹{product.price.toLocaleString("en-IN")}</span>
            {product.originalPrice && <><span className="text-ink/40 line-through">₹{product.originalPrice.toLocaleString("en-IN")}</span><span className="text-sm font-medium text-verified">{discount}% off</span></>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-ink/60">
            <span className="rounded-full bg-paper px-3 py-1">{conditionLabel[product.condition]}</span>
            <span className="rounded-full bg-paper px-3 py-1">{product.location}</span>
            {product.university && <span className="rounded-full bg-paper px-3 py-1">{product.university}</span>}
            <span className="flex items-center gap-1 rounded-full bg-paper px-3 py-1"><Eye size={12} /> {product.views} views</span>
          </div>

          {seller && (
            <Link href={`/user/${seller.user.id}`} className="mt-6 flex items-center gap-3 rounded-card border border-black/5 bg-white p-4 hover:border-navy/30">
              <Avatar name={seller.user.name} src={seller.user.photoURL} size={48} />
              <div className="flex-1">
                <p className="flex items-center gap-1 text-sm font-medium text-ink">{seller.user.name}{seller.user.verified && <BadgeCheck size={14} className="text-verified" />}</p>
                <p className="flex items-center gap-1 text-xs text-ink/50">
                  <Star size={12} className="fill-gold text-gold" /> {seller.user.ratingCount ? `${seller.user.rating} (${seller.user.ratingCount} reviews)` : "No reviews yet"}
                  {seller.user.verified && <span className="ml-1 text-verified">· Verified Student</span>}
                </p>
              </div>
            </Link>
          )}

          <ProductActions saved={savedSet.has(product.id)} product={{ id: product.id, sellerId: product.sellerId, price: product.price, negotiable: product.negotiable, status: product.status, title: product.title }} />
          {!me && <p className="mt-3 text-xs text-ink/40"><Link href="/login" className="font-medium text-navy">Log in</Link> to chat, make offers, or save this item.</p>}
        </div>
      </div>

      {moreFromSeller.length > 0 && (
        <section className="mt-14"><h2 className="font-display text-xl font-semibold text-ink">More from this seller</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{moreFromSeller.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}</div></section>
      )}
      {similar.length > 0 && (
        <section className="mt-14"><h2 className="font-display text-xl font-semibold text-ink">Similar products</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{similar.slice(0, 4).map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}</div></section>
      )}
    </div>
  );
}

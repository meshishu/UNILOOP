import { notFound } from "next/navigation";
import { BadgeCheck, Star } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import Avatar from "@/components/Avatar";
import { getUserProfile, getSellerListings, getWishlistIds } from "@/lib/server-api";

export default async function PublicProfile({ params }: { params: { id: string } }) {
  const profile = await getUserProfile(params.id);
  if (!profile) notFound();
  const [listings, saved] = await Promise.all([getSellerListings(params.id), getWishlistIds()]);
  const u = profile.user, savedSet = new Set(saved);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <div className="flex items-center gap-5 rounded-card border border-black/5 bg-white p-6">
        <Avatar name={u.name} src={u.photoURL} size={72} />
        <div>
          <p className="flex items-center gap-2 font-display text-xl font-semibold">{u.name}{u.verified && <span className="flex items-center gap-1 rounded-full bg-verified/10 px-2 py-0.5 text-xs font-medium text-verified"><BadgeCheck size={13} /> Verified Student</span>}</p>
          <p className="text-sm text-ink/50">{u.university ?? u.campus ?? "UNI LOOP member"}</p>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink/60"><Star size={13} className="fill-gold text-gold" /> {u.ratingCount ? `${u.rating} (${u.ratingCount} reviews)` : "No reviews yet"}</p>
        </div>
      </div>
      <h2 className="mt-10 font-display text-xl font-semibold">Listings</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{listings.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}</div>
      <h2 className="mt-10 font-display text-xl font-semibold">Reviews</h2>
      <div className="mt-4 space-y-3">{profile.reviews.map(r => <div key={r.id} className="rounded-card border border-black/5 bg-white p-4"><p className="flex gap-0.5">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} className="fill-gold text-gold" />)}<span className="ml-2 text-xs text-ink/40">{r.reviewerName}</span></p><p className="mt-1.5 text-sm text-ink/70">{r.comment}</p></div>)}</div>
    </div>
  );
}

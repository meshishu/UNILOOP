import Link from "next/link";
import { BadgeCheck, Star, Settings, Package, Heart, Clock } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import Avatar from "@/components/Avatar";
import VerificationForm from "@/components/VerificationForm";
import { getUniversities, getMyListings, getMyWishlist, getUserProfile, getMyVerification, requireUser } from "@/lib/server-api";

export default async function ProfilePage() {
  const me = await requireUser();
  const [listings, wishlist, profile, universities, requests] = await Promise.all([getMyListings(), getMyWishlist(), getUserProfile(me.id), getUniversities(), getMyVerification()]);
  const lastRequest = requests[0];
  const reviews = profile?.reviews ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <div className="flex flex-col items-start gap-5 rounded-card border border-black/5 bg-white p-6 sm:flex-row sm:items-center">
        <Avatar name={me.name} src={me.photoURL} size={80} />
        <div className="flex-1">
          <p className="flex items-center gap-1.5 font-display text-xl font-semibold text-ink">{me.name}{me.verified && <span className="flex items-center gap-1 rounded-full bg-verified/10 px-2 py-0.5 text-xs font-medium text-verified"><BadgeCheck size={13} /> Verified Student</span>}</p>
          <p className="text-sm text-ink/50">{me.university ?? me.campus ?? me.email}</p>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink/60"><Star size={13} className="fill-gold text-gold" /> {me.ratingCount ? `${me.rating} · ${me.ratingCount} reviews` : "No reviews yet"} · Joined {new Date(me.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p>
        </div>
        <Link href="/settings" className="flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-ink hover:border-navy/40"><Settings size={15} /> Edit profile</Link>
      </div>

      {!me.verified && (
        <div className="mt-5 rounded-card border border-gold/30 bg-gold/10 p-5">
          {me.verificationStatus === "pending" ? (
            <p className="flex items-center gap-2 text-sm text-ink/80"><Clock size={16} /> Your verification request is being reviewed by our team. You&apos;ll get a notification once it&apos;s decided.</p>
          ) : (
            <>
              <p className="font-medium text-ink">Get your Verified Student badge</p>
              <p className="mt-1 text-sm text-ink/70">Verified students get a badge on their profile and listings, building trust with buyers.</p>
              {me.verificationStatus === "rejected" && lastRequest?.adminComment && <p className="mt-2 text-sm text-danger">Last request rejected: {lastRequest.adminComment}</p>}
              <VerificationForm universities={universities} defaultUniversityId={me.universityId} />
            </>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link href="/my-listings" className="rounded-card border border-black/5 bg-white p-5 text-center hover:border-navy/30"><p className="flex items-center justify-center gap-1.5 text-2xl font-semibold"><Package size={18} /> {listings.length}</p><p className="text-xs text-ink/50">My listings</p></Link>
        <Link href="/wishlist" className="rounded-card border border-black/5 bg-white p-5 text-center hover:border-navy/30"><p className="flex items-center justify-center gap-1.5 text-2xl font-semibold"><Heart size={18} /> {wishlist.length}</p><p className="text-xs text-ink/50">Wishlist</p></Link>
        <div className="rounded-card border border-black/5 bg-white p-5 text-center"><p className="text-2xl font-semibold">{reviews.length}</p><p className="text-xs text-ink/50">Reviews received</p></div>
      </div>

      <section className="mt-10"><h2 className="font-display text-xl font-semibold text-ink">Active listings</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{listings.filter(p => p.status === "active").map(p => <ProductCard key={p.id} product={p} />)}</div></section>

      <section className="mt-10"><h2 className="font-display text-xl font-semibold text-ink">Reviews</h2>
        <div className="mt-4 space-y-3">
          {reviews.map(r => (<div key={r.id} className="rounded-card border border-black/5 bg-white p-4">
            <p className="flex items-center gap-1">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} className="fill-gold text-gold" />)}<span className="ml-2 text-xs text-ink/40">{r.reviewerName}</span></p>
            <p className="mt-1.5 text-sm text-ink/70">{r.comment}</p></div>))}
          {reviews.length === 0 && <p className="text-sm text-ink/50">Reviews appear here after completed transactions.</p>}
        </div></section>
    </div>
  );
}

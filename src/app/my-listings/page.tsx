import Link from "next/link";
import { getMyListings } from "@/lib/server-api";
import { assetUrl } from "@/lib/api";
import { EmptyState } from "@/components/Notice";
import ListingRowActions from "@/components/ListingRowActions";

export default async function MyListingsPage() {
  const items = await getMyListings();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl font-semibold">My listings</h1><Link href="/sell" className="rounded-full bg-navy px-4 py-2 text-sm font-medium text-white">New listing</Link></div>
      <div className="mt-8 space-y-3">
        {items.map(p => (
          <div key={p.id} className="flex items-center gap-4 rounded-card border border-black/5 bg-white p-4">
            <img src={assetUrl(p.images[0])} className="h-16 w-16 rounded-lg object-cover" alt="" />
            <div className="min-w-0 flex-1">
              <Link href={`/product/${p.id}`} className="block truncate text-sm font-medium text-ink hover:text-navy">{p.title}</Link>
              <p className="text-xs text-ink/50">₹{p.price.toLocaleString("en-IN")} · {p.views} views · <span className="capitalize">{p.status}</span>{p.moderationStatus === "rejected" && <span className="text-danger"> · rejected by moderator</span>}</p>
            </div>
            <ListingRowActions id={p.id} status={p.status} />
          </div>
        ))}
        {items.length === 0 && <EmptyState title="You haven't listed anything yet" body="Turn that old textbook into cash." />}
      </div>
    </div>
  );
}

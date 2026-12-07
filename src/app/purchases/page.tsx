import Link from "next/link";
import TxActions from "@/components/TxActions";
import { EmptyState } from "@/components/Notice";
import { assetUrl } from "@/lib/api";
import { getMyPurchases, requireUser } from "@/lib/server-api";

const style: Record<string, string> = { pending: "bg-gold/15 text-ink", completed: "bg-verified/15 text-verified", cancelled: "bg-black/5 text-ink/40" };

export default async function Page() {
  await requireUser();
  const items = await getMyPurchases();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">My purchases</h1>
      <div className="mt-8 space-y-3">
        {items.map(t => (
          <div key={t.id} className="flex flex-wrap items-center gap-4 rounded-card border border-black/5 bg-white p-4">
            <img src={assetUrl(t.productImage)} className="h-14 w-14 rounded-lg object-cover" alt="" />
            <div className="min-w-0 flex-1">
              <Link href={`/product/${t.productId}`} className="block truncate text-sm font-medium text-ink hover:text-navy">{t.productTitle ?? "Removed listing"}</Link>
              <p className="text-xs text-ink/50">Seller: <Link href={`/user/${t.counterpartId}`} className="hover:text-navy">{t.counterpartName}</Link> · {new Date(t.createdAt).toLocaleDateString("en-IN")} · paid in person</p>
            </div>
            <div className="text-right"><p className="font-display font-semibold">₹{t.amount.toLocaleString("en-IN")}</p><span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${style[t.status]}`}>{t.status}</span></div>
            <TxActions tx={t} role="buyer" />
          </div>
        ))}
        {items.length === 0 && <EmptyState title="Nothing here yet" />}
      </div>
    </div>
  );
}

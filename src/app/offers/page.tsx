import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import OfferActions from "@/components/OfferActions";
import { EmptyState } from "@/components/Notice";
import { assetUrl } from "@/lib/api";
import { getMyOffers, requireUser } from "@/lib/server-api";

const statusStyle: Record<string, string> = { pending: "bg-gold/15 text-ink", accepted: "bg-verified/15 text-verified", rejected: "bg-danger/10 text-danger", countered: "bg-navy/10 text-navy", expired: "bg-black/5 text-ink/40" };

export default async function OffersPage() {
  const me = await requireUser();
  const offers = await getMyOffers();
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Offers</h1>
      <p className="mt-1 text-sm text-ink/50">Offers you&apos;ve made and received. Open offers expire after 48 hours.</p>
      <div className="mt-8 space-y-3">
        {offers.map(o => {
          const sent = o.buyerId === me.id;
          const sellerTurn = !sent && o.status === "pending";
          const buyerTurn = sent && o.status === "countered";
          return (
            <div key={o.id} className="flex flex-wrap items-center gap-4 rounded-card border border-black/5 bg-white p-4">
              <img src={assetUrl(o.productImage)} className="h-14 w-14 rounded-lg object-cover" alt="" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{o.productTitle}</p>
                <p className="flex items-center gap-1 text-xs text-ink/50">{sent ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}{sent ? `You offered ${o.sellerName}` : `${o.buyerName} offered you`} · listed ₹{o.listedPrice.toLocaleString("en-IN")}</p>
              </div>
              <div className="text-right">
                <p className="font-display font-semibold">₹{o.amount.toLocaleString("en-IN")}</p>
                {o.counterAmount != null && <p className="text-xs text-navy">Counter: ₹{o.counterAmount.toLocaleString("en-IN")}</p>}
                <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusStyle[o.status]}`}>{o.status}</span>
              </div>
              {(sellerTurn || buyerTurn) && <OfferActions id={o.id} mode={sellerTurn ? "seller" : "buyer"} min={o.amount} max={o.listedPrice} />}
            </div>
          );
        })}
        {offers.length === 0 && <EmptyState title="No offers yet" body="Offers you make or receive on listings will show up here." />}
      </div>
    </div>
  );
}

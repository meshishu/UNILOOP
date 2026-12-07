"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Flag, Share2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import WishlistButton from "./WishlistButton";
import { ErrorText, inputCls, primaryBtn, ghostBtn } from "./Notice";

const REASONS = [["fraud", "Fraud"], ["fake-product", "Fake product"], ["spam", "Spam"], ["harassment", "Harassment"], ["prohibited-item", "Prohibited item"], ["wrong-info", "Wrong information"], ["other", "Other"]];

export default function ProductActions({ product, saved }: { product: { id: string; sellerId: string; price: number; negotiable: boolean; status: string; title: string }; saved: boolean }) {
  const { user } = useAuth();
  const router = useRouter();
  const [panel, setPanel] = useState<null | "offer" | "report">(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("fraud");
  const [desc, setDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isOwner = user?.id === product.sellerId;
  const available = product.status === "active";

  async function run(fn: () => Promise<void>) {
    setErr(null); setMsg(null); setBusy(true);
    try { await fn(); }
    catch (e) {
      if (e instanceof ApiError && e.status === 401) { router.push("/login"); return; }
      setErr(e instanceof Error ? e.message : "Something went wrong");
    } finally { setBusy(false); }
  }

  const chat = () => run(async () => {
    const { conversationId } = await api<{ conversationId: string }>("/conversations", { body: { productId: product.id } });
    router.push(`/messages?c=${conversationId}`);
  });
  const sendOffer = () => run(async () => {
    await api("/offers", { body: { productId: product.id, amount: Number(amount) } });
    setMsg("Offer sent! The seller has been notified."); setPanel(null); setAmount("");
  });
  const reserve = () => run(async () => {
    await api("/transactions", { body: { productId: product.id } });
    setMsg("Reserved! Chat with the seller to arrange the meet-up. They'll confirm once the deal is done.");
    router.refresh();
  });
  const sendReport = () => run(async () => {
    await api("/reports", { body: { targetType: "listing", targetId: product.id, reason, description: desc } });
    setMsg("Thanks — our moderators will review this listing."); setPanel(null); setDesc("");
  });
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product.title, url }); } catch {} }
    else { await navigator.clipboard.writeText(url); setMsg("Link copied to clipboard."); }
  };

  return (
    <div className="mt-5 space-y-2.5">
      {isOwner ? (
        <a href={`/listing/${product.id}/edit`} className={`${primaryBtn} block w-full text-center`}>Edit your listing</a>
      ) : (
        <>
          <button disabled={busy} onClick={chat} className={`${primaryBtn} w-full py-3`}>Chat with seller</button>
          {available && product.negotiable && <button onClick={() => setPanel(panel === "offer" ? null : "offer")} className={`${ghostBtn} w-full py-3`}>Make an offer</button>}
          {available && <button disabled={busy} onClick={reserve} className={`${ghostBtn} w-full py-3`}>Reserve at ₹{product.price.toLocaleString("en-IN")}</button>}
        </>
      )}

      {panel === "offer" && (
        <div className="rounded-card border border-black/10 bg-white p-4">
          <p className="mb-2 text-sm text-ink/70">Your offer (max ₹{product.price.toLocaleString("en-IN")})</p>
          <div className="flex gap-2">
            <input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" placeholder="e.g. 1600" className={inputCls} />
            <button disabled={busy || !amount} onClick={sendOffer} className={primaryBtn}>Send</button>
          </div>
          <p className="mt-2 text-xs text-ink/40">Offers expire after 48 hours if the seller doesn&apos;t respond.</p>
        </div>
      )}

      <div className="flex gap-2.5">
        <WishlistButton productId={product.id} saved={saved} label className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-black/10 py-2.5 text-sm text-ink/70 hover:border-navy/30" />
        <button onClick={share} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-black/10 py-2.5 text-sm text-ink/70 hover:border-navy/30"><Share2 size={15} /> Share</button>
        {!isOwner && <button onClick={() => setPanel(panel === "report" ? null : "report")} className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-black/10 py-2.5 text-sm text-danger hover:border-danger/40"><Flag size={15} /> Report</button>}
      </div>

      {panel === "report" && (
        <div className="space-y-2 rounded-card border border-black/10 bg-white p-4">
          <select value={reason} onChange={e => setReason(e.target.value)} className={inputCls}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} placeholder="Tell us what's wrong (min 10 characters)" className={inputCls} />
          <button disabled={busy || desc.trim().length < 10} onClick={sendReport} className={primaryBtn}>Submit report</button>
        </div>
      )}

      <ErrorText message={err} />
      {msg && <p className="rounded-lg bg-verified/10 px-3 py-2 text-xs text-verified">{msg}</p>}
      <p className="text-xs text-ink/40">Stay safe: meet in public campus areas and never pay in advance. UNI LOOP will never ask you for OTPs or card details.</p>
    </div>
  );
}

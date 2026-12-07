"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { inputCls, ErrorText } from "./Notice";

export default function TxActions({ tx, role }: { tx: { id: string; status: string; reviewed: number }; role: "buyer" | "seller" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function run(fn: () => Promise<unknown>) { setBusy(true); setErr(null); try { await fn(); setReviewing(false); router.refresh(); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); } finally { setBusy(false); } }

  return (
    <div className="flex flex-col items-end gap-2 text-xs">
      <div className="flex gap-2">
        {tx.status === "pending" && role === "seller" && <button disabled={busy} onClick={() => run(() => api(`/transactions/${tx.id}/complete`, { body: {} }))} className="rounded-full bg-verified/10 px-3 py-1.5 font-medium text-verified">Confirm sale</button>}
        {tx.status === "pending" && <button disabled={busy} onClick={() => confirm("Cancel this reservation?") && run(() => api(`/transactions/${tx.id}/cancel`, { body: {} }))} className="rounded-full bg-danger/10 px-3 py-1.5 font-medium text-danger">Cancel</button>}
        {tx.status === "completed" && !tx.reviewed && <button onClick={() => setReviewing(v => !v)} className="rounded-full bg-navy px-3 py-1.5 font-medium text-white">Leave a review</button>}
        {tx.status === "completed" && !!tx.reviewed && <span className="text-ink/40">Reviewed ✓</span>}
      </div>
      {reviewing && (
        <div className="w-64 space-y-2 rounded-card border border-black/10 bg-white p-3 text-left">
          <div className="flex gap-1">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}><Star size={20} className={n <= rating ? "fill-gold text-gold" : "text-ink/20"} /></button>)}</div>
          <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="How did it go?" className={inputCls} />
          <button disabled={busy || comment.trim().length < 3} onClick={() => run(() => api("/reviews", { body: { transactionId: tx.id, rating, comment } }))} className="rounded-full bg-navy px-4 py-1.5 text-white">Submit review</button>
        </div>
      )}
      <ErrorText message={err} />
    </div>
  );
}

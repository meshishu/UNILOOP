"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { inputCls } from "./Notice";

export default function OfferActions({ id, mode, max, min }: { id: string; mode: "seller" | "buyer"; max: number; min: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [counter, setCounter] = useState(false);
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function respond(action: string, amt?: number) {
    setBusy(true); setErr(null);
    try { await api(`/offers/${id}/respond`, { body: { action, amount: amt } }); router.refresh(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Failed"); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2 text-xs">
        <button disabled={busy} onClick={() => respond("accept")} className="rounded-full bg-verified/10 px-3 py-1.5 font-medium text-verified">Accept</button>
        {mode === "seller" && <button disabled={busy} onClick={() => setCounter(v => !v)} className="rounded-full border border-black/10 px-3 py-1.5 font-medium text-ink/70">Counter</button>}
        <button disabled={busy} onClick={() => respond("reject")} className="rounded-full bg-danger/10 px-3 py-1.5 font-medium text-danger">Reject</button>
      </div>
      {counter && (
        <div className="flex gap-2"><input value={amount} onChange={e => setAmount(e.target.value)} inputMode="numeric" placeholder={`₹${min}–${max}`} className={`${inputCls} w-28 py-1.5`} />
          <button disabled={busy || !amount} onClick={() => respond("counter", Number(amount))} className="rounded-full bg-navy px-3 py-1.5 text-xs text-white">Send</button></div>
      )}
      {err && <p className="text-xs text-danger">{err}</p>}
    </div>
  );
}

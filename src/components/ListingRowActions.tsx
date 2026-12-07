"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

export default function ListingRowActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(fn: () => Promise<unknown>) { setBusy(true); try { await fn(); router.refresh(); } catch (e) { alert(e instanceof Error ? e.message : "Failed"); } finally { setBusy(false); } }
  return (
    <div className="flex shrink-0 gap-2 text-xs">
      <Link href={`/listing/${id}/edit`} className="rounded-full border border-black/10 px-3 py-1.5 hover:border-navy/40">Edit</Link>
      {status === "draft" && <button disabled={busy} onClick={() => act(() => api(`/products/${id}`, { method: "PATCH", body: { status: "active" } }))} className="rounded-full bg-navy px-3 py-1.5 text-white">Publish</button>}
      {status === "active" && <button disabled={busy} onClick={() => act(() => api(`/products/${id}`, { method: "PATCH", body: { status: "sold" } }))} className="rounded-full border border-black/10 px-3 py-1.5 hover:border-navy/40">Mark sold</button>}
      <button disabled={busy} onClick={() => confirm("Delete this listing?") && act(() => api(`/products/${id}`, { method: "DELETE" }))} className="rounded-full px-3 py-1.5 text-danger hover:bg-danger/10">Delete</button>
    </div>
  );
}

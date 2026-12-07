"use client";

import { useCallback, useEffect, useState } from "react";
import { Users, ShieldCheck, Package, Flag, IndianRupee, CheckCircle2, XCircle, Receipt, Star } from "lucide-react";
import { api, assetUrl } from "@/lib/api";
import { ErrorText, inputCls, primaryBtn } from "./Notice";

const TABS = ["Overview", "Verifications", "Listings", "Reports", "Users", "Transactions", "Categories", "Ads"] as const;
type Tab = (typeof TABS)[number];
const inr = (n: number) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

function Bars({ title, rows, label, value }: { title: string; rows: any[]; label: string; value: string }) {
  const max = Math.max(1, ...rows.map(r => r[value]));
  return (
    <div className="rounded-card border border-black/5 bg-white p-5">
      <p className="text-sm font-medium text-ink">{title}</p>
      <div className="mt-3 space-y-1.5">
        {rows.length === 0 && <p className="text-xs text-ink/40">No data yet</p>}
        {rows.slice(0, 10).map((r, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-24 shrink-0 truncate text-ink/60">{String(r[label]).slice(label === "day" ? 5 : 0)}</span>
            <div className="h-2 flex-1 rounded-full bg-paper"><div className="h-2 rounded-full bg-navy" style={{ width: `${(r[value] / max) * 100}%` }} /></div>
            <span className="w-10 text-right text-ink/70">{r[value]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("Overview");
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [newCat, setNewCat] = useState("");

  const load = useCallback(async () => {
    setErr(null); setData(null);
    try {
      const paths: Record<Tab, string[]> = {
        Overview: ["/admin/stats", "/admin/analytics"], Verifications: ["/admin/verifications"], Listings: ["/admin/products"],
        Reports: ["/admin/reports"], Users: [`/admin/users?q=${encodeURIComponent(q)}`], Transactions: ["/admin/transactions", "/admin/revenue"],
        Categories: ["/admin/categories"], Ads: ["/admin/ads"],
      };
      setData(await Promise.all(paths[tab].map(p => api(p))));
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed to load"); }
  }, [tab, q]);
  useEffect(() => { load(); }, [load]);

  async function act(path: string, body: unknown, method = "POST") {
    setBusy(true); setErr(null);
    try { await api(path, { method, body }); await load(); } catch (e) { setErr(e instanceof Error ? e.message : "Action failed"); } finally { setBusy(false); }
  }

  const d = data as any[] | null;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Admin dashboard</h1>
      <div className="mt-5 flex gap-1 overflow-x-auto border-b border-black/10">
        {TABS.map(t => <button key={t} onClick={() => setTab(t)} className={`shrink-0 border-b-2 px-4 py-2 text-sm ${tab === t ? "border-navy font-medium text-navy" : "border-transparent text-ink/60"}`}>{t}</button>)}
      </div>
      <div className="mt-6 space-y-4"><ErrorText message={err} />{!d && !err && <p className="text-sm text-ink/40">Loading...</p>}</div>

      {d && tab === "Overview" && (() => { const s = d[0], a = d[1]; const stats = [
        [Users, "Total users", s.totalUsers], [ShieldCheck, "Verified students", s.verifiedStudents], [Package, "Active listings", s.activeListings], [Star, "Sold products", s.soldProducts],
        [Receipt, "Transactions", s.transactions], [IndianRupee, "Revenue (paid)", inr(s.revenue)], [Flag, "Open reports", s.openReports], [ShieldCheck, "Pending verifications", s.pendingVerifications], [Star, "Featured listings", s.featuredListings]] as const;
        return (<>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{stats.map(([Icon, label, v]) => <div key={label} className="rounded-card border border-black/5 bg-white p-5"><Icon size={18} className="text-navy" /><p className="mt-3 text-2xl font-semibold text-ink">{v}</p><p className="text-xs text-ink/50">{label}</p></div>)}</div>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Bars title="New users (30 days)" rows={a.usersOverTime} label="day" value="count" />
            <Bars title="New listings (30 days)" rows={a.listingsOverTime} label="day" value="count" />
            <Bars title="Completed sales (30 days)" rows={a.salesOverTime} label="day" value="count" />
            <Bars title="Listings by category" rows={a.categories} label="category" value="count" />
            <Bars title="Reports by status" rows={a.reportsByStatus} label="status" value="count" />
            <Bars title="Revenue by product (₹)" rows={a.revenueByKind} label="kind" value="amount" />
          </div>
          <p className="mt-4 text-xs text-ink/40">Revenue counts only payments confirmed by the payment provider&apos;s webhook.</p></>); })()}

      {d && tab === "Verifications" && <div className="space-y-3">{d[0].items.map((v: any) => (
        <div key={v.id} className="flex flex-wrap items-center gap-4 rounded-card border border-black/5 bg-white p-4">
          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{v.userName} <span className="text-ink/40">· {v.university}</span></p>
            <p className="text-xs text-ink/60">ID {v.studentIdNumber} · {v.universityEmail} {v.emailDomainMatch ? <span className="text-verified">(domain matches)</span> : <span className="text-danger">(domain does NOT match)</span>}</p>
            {v.hasDocument && <a className="text-xs text-navy" target="_blank" href={`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api"}/verification/${v.id}/document`}>View private document</a>}</div>
          <button disabled={busy} onClick={() => act(`/admin/verifications/${v.id}/decide`, { decision: "approve" })} className="flex items-center gap-1 rounded-full bg-verified/10 px-3 py-1.5 text-xs font-medium text-verified"><CheckCircle2 size={13} /> Approve</button>
          <button disabled={busy} onClick={() => { const c = prompt("Reason for rejection:"); if (c) act(`/admin/verifications/${v.id}/decide`, { decision: "reject", comment: c }); }} className="flex items-center gap-1 rounded-full bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger"><XCircle size={13} /> Reject</button>
        </div>))}{d[0].items.length === 0 && <p className="text-sm text-ink/50">No pending verification requests.</p>}</div>}

      {d && tab === "Listings" && <div className="space-y-2">{d[0].items.map((p: any) => (
        <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-card border border-black/5 bg-white p-3">
          <img src={assetUrl(p.images[0])} className="h-12 w-12 rounded-md object-cover" alt="" />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{p.title}</p><p className="text-xs text-ink/50">{inr(p.price)} · {p.seller?.name} · {p.status} · {p.moderationStatus}{p.featured ? " · featured" : ""}</p></div>
          <div className="flex gap-2 text-xs">
            {p.moderationStatus !== "approved" && <button onClick={() => act(`/admin/products/${p.id}/moderate`, { action: "approve" })} className="rounded-full bg-verified/10 px-3 py-1 text-verified">Approve</button>}
            {p.moderationStatus === "approved" && <button onClick={() => act(`/admin/products/${p.id}/moderate`, { action: "reject" })} className="rounded-full border border-black/10 px-3 py-1">Reject</button>}
            <button onClick={() => act(`/admin/products/${p.id}/moderate`, { action: p.featured ? "unfeature" : "feature" })} className="rounded-full border border-black/10 px-3 py-1">{p.featured ? "Unfeature" : "Feature"}</button>
            {p.status !== "removed" ? <button onClick={() => confirm("Remove this listing?") && act(`/admin/products/${p.id}/moderate`, { action: "remove" })} className="rounded-full bg-danger/10 px-3 py-1 text-danger">Remove</button> : <button onClick={() => act(`/admin/products/${p.id}/moderate`, { action: "restore" })} className="rounded-full border border-black/10 px-3 py-1">Restore</button>}
          </div></div>))}</div>}

      {d && tab === "Reports" && <div className="space-y-2">{d[0].items.map((r: any) => (
        <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-card border border-black/5 bg-white p-4">
          <div className="min-w-0 flex-1"><p className="text-sm font-medium capitalize">{r.reason.replace("-", " ")} <span className="font-normal text-ink/40">· {r.targetType} {r.targetId.slice(0, 8)} · by {r.reporterName}</span></p><p className="text-sm text-ink/70">{r.description}</p></div>
          <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs capitalize">{r.status}</span>
          <div className="flex gap-2 text-xs">{["reviewing", "resolved", "dismissed"].map(s => <button key={s} disabled={r.status === s} onClick={() => act(`/admin/reports/${r.id}/resolve`, { status: s })} className="rounded-full border border-black/10 px-3 py-1 capitalize disabled:opacity-40">{s}</button>)}</div></div>))}</div>}

      {d && tab === "Users" && <div>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name or email" className={`${inputCls} mb-4 max-w-sm`} />
        <div className="space-y-2">{d[0].items.map((u: any) => (
          <div key={u.id} className="flex flex-wrap items-center gap-3 rounded-card border border-black/5 bg-white p-3 text-sm">
            <div className="min-w-0 flex-1"><p className="font-medium">{u.name} {u.verified ? <span className="text-xs text-verified">✓ verified</span> : null} {u.role === "admin" && <span className="text-xs text-navy">admin</span>}</p><p className="text-xs text-ink/50">{u.email} · {u.university ?? "no university"} · {u.verificationStatus}</p></div>
            {u.role !== "admin" && <button disabled={busy} onClick={() => act(`/admin/users/${u.id}/ban`, { banned: !u.banned })} className={`rounded-full px-3 py-1 text-xs ${u.banned ? "border border-black/10" : "bg-danger/10 text-danger"}`}>{u.banned ? "Unsuspend" : "Suspend"}</button>}
          </div>))}</div></div>}

      {d && tab === "Transactions" && <>
        <p className="mb-3 text-sm text-ink/60">Platform revenue (confirmed payments): <b>{inr(d[1].total)}</b> · Plans: Boost {inr(d[1].plans.boost.amount)}, Featured {inr(d[1].plans.featured.amount)}, Seller Pro {inr(d[1].plans.seller_pro.amount)}/month</p>
        <div className="overflow-x-auto rounded-card border border-black/5 bg-white"><table className="w-full text-left text-sm"><thead className="bg-paper text-xs text-ink/50"><tr>{["Type", "Item", "Buyer", "Seller", "Amount", "Status", "Payment", "Date"].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>{d[0].items.map((t: any) => <tr key={t.id} className="border-t border-black/5"><td className="px-3 py-2 capitalize">{t.kind.replace("_", " ")}</td><td className="px-3 py-2">{t.productTitle ?? "—"}</td><td className="px-3 py-2">{t.buyerName}</td><td className="px-3 py-2">{t.sellerName ?? "—"}</td><td className="px-3 py-2">{inr(t.amount)}</td><td className="px-3 py-2 capitalize">{t.status}</td><td className="px-3 py-2 capitalize">{t.paymentStatus}</td><td className="px-3 py-2">{new Date(t.createdAt).toLocaleDateString("en-IN")}</td></tr>)}</tbody></table></div></>}

      {d && tab === "Categories" && <div className="max-w-xl space-y-2">
        <div className="mb-4 flex gap-2"><input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="New category name" className={inputCls} /><button disabled={!newCat || busy} onClick={async () => { await act("/admin/categories", { name: newCat }); setNewCat(""); }} className={primaryBtn}>Add</button></div>
        {d[0].items.map((c: any) => <div key={c.slug} className="flex items-center justify-between rounded-card border border-black/5 bg-white p-3 text-sm"><span>{c.name} <span className="text-xs text-ink/40">/{c.slug}</span></span><button onClick={() => act(`/admin/categories/${c.slug}`, { active: !c.active }, "PATCH")} className="rounded-full border border-black/10 px-3 py-1 text-xs">{c.active ? "Disable" : "Enable"}</button></div>)}</div>}

      {d && tab === "Ads" && <div className="space-y-2">{d[0].items.map((ad: any) => <div key={ad.id} className="flex items-center gap-3 rounded-card border border-black/5 bg-white p-3"><img src={assetUrl(ad.image)} className="h-12 w-20 rounded-md object-cover" alt="" /><div className="flex-1 text-sm"><p className="font-medium">{ad.title}</p><p className="text-xs text-ink/50">{ad.destination} · {ad.startDate.slice(0, 10)} → {ad.endDate.slice(0, 10)}</p></div><button onClick={() => confirm("Delete ad?") && act(`/admin/ads/${ad.id}`, undefined, "DELETE")} className="text-xs text-danger">Delete</button></div>)}</div>}
    </div>
  );
}

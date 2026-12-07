"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, MessageCircle, Tag, ShieldCheck, TrendingDown, CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { timeAgo } from "@/lib/format";
import type { AppNotification } from "@/lib/types";

const iconFor: Record<string, any> = { offer_received: Tag, offer_accepted: CheckCircle2, offer_rejected: XCircle, offer_countered: Tag, message: MessageCircle, listing_approved: CheckCircle2, listing_rejected: XCircle, verification_approved: ShieldCheck, verification_rejected: XCircle, price_drop: TrendingDown };

export default function NotificationsList({ items }: { items: AppNotification[] }) {
  const router = useRouter();
  const { refresh } = useAuth();
  const unread = items.filter(n => !n.read).length;
  async function readAll() { await api("/notifications/read-all", { body: {} }); await refresh(); router.refresh(); }
  async function readOne(id: string) { await api(`/notifications/${id}/read`, { body: {} }).catch(() => {}); refresh(); }
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-3xl font-semibold text-ink">Notifications</h1>{unread > 0 && <button onClick={readAll} className="text-sm font-medium text-navy">Mark all as read</button>}</div>
      <p className="mt-1 text-sm text-ink/50">{unread} unread</p>
      <div className="mt-8 space-y-2">
        {items.map(n => { const Icon = iconFor[n.type] ?? Bell; return (
          <Link key={n.id} href={n.link ?? "#"} onClick={() => !n.read && readOne(n.id)} className={`flex items-start gap-3 rounded-card border p-4 transition hover:border-navy/30 ${n.read ? "border-black/5 bg-white" : "border-navy/20 bg-navy/[0.03]"}`}>
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper text-navy"><Icon size={15} /></span>
            <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink">{n.title}</p><p className="mt-0.5 text-sm text-ink/60">{n.message}</p><p className="mt-1 text-xs text-ink/40">{timeAgo(n.createdAt)}</p></div>
            {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold" />}
          </Link>); })}
        {items.length === 0 && <div className="rounded-card border border-dashed border-black/15 bg-white p-16 text-center text-sm font-medium">No notifications yet</div>}
      </div>
    </div>
  );
}

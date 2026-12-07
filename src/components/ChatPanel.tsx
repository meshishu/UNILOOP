"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Ban, Flag } from "lucide-react";
import { api } from "@/lib/api";
import type { ChatMessage, ConversationSummary } from "@/lib/types";
import Avatar from "./Avatar";
import { ErrorText } from "./Notice";

export default function ChatPanel({ conversations, currentUserId, initialId }: { conversations: ConversationSummary[]; currentUserId: string; initialId?: string }) {
  const [list, setList] = useState(conversations);
  const [activeId, setActiveId] = useState<string | undefined>(initialId ?? conversations[0]?.id);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const active = list.find(c => c.id === activeId);

  async function load(id: string) {
    try {
      const r = await api<{ items: ChatMessage[] }>(`/conversations/${id}/messages`);
      setMessages(prev => (prev.length === r.items.length && prev.at(-1)?.id === r.items.at(-1)?.id ? prev : r.items));
    } catch {}
  }
  useEffect(() => {
    if (!activeId) return;
    setMessages([]); setErr(null); setNote(null); load(activeId);
    setList(l => l.map(c => (c.id === activeId ? { ...c, unread: 0 } : c)));
    const t = setInterval(() => load(activeId), 5000); // light polling; swap for SSE/WebSocket at scale
    return () => clearInterval(t);
  }, [activeId]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    setErr(null);
    try { await api(`/conversations/${activeId}/messages`, { body: { message: text } }); setText(""); await load(activeId); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not send"); }
  }
  async function block() {
    if (!active || !confirm(`Block ${active.otherName}? You won't be able to message each other.`)) return;
    try { await api(`/blocks/${active.otherId}`, { body: {} }); setNote("User blocked."); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
  }
  async function report() {
    if (!active) return;
    const description = prompt("What's wrong? (min 10 characters)");
    if (!description || description.trim().length < 10) return;
    try { await api("/reports", { body: { targetType: "user", targetId: active.otherId, reason: "harassment", description } }); setNote("Report sent to moderators."); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
  }

  return (
    <div className="grid overflow-hidden rounded-card border border-black/5 bg-white md:h-[70vh] md:grid-cols-[300px_1fr]">
      <div className="max-h-64 overflow-y-auto border-b border-black/5 md:max-h-none md:border-b-0 md:border-r">
        {list.map(c => (
          <button key={c.id} onClick={() => setActiveId(c.id)} className={`flex w-full gap-3 border-b border-black/5 p-4 text-left hover:bg-paper ${c.id === activeId ? "bg-paper" : ""}`}>
            <Avatar name={c.otherName} src={c.otherPhoto} size={44} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-sm font-medium text-ink">{c.otherName}{c.otherVerified ? <BadgeCheck size={13} className="text-verified" /> : null}</p>
              <p className="truncate text-xs text-ink/50">{c.productTitle}</p>
              <p className="truncate text-xs text-ink/60">{c.lastMessage}</p>
            </div>
            {c.unread > 0 && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy text-[10px] text-white">{c.unread}</span>}
          </button>
        ))}
        {list.length === 0 && <p className="p-6 text-sm text-ink/50">No conversations yet. Open a listing and tap &ldquo;Chat with seller&rdquo;.</p>}
      </div>

      <div className="flex min-h-[50vh] flex-col">
        {active ? (
          <>
            <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
              <div><p className="text-sm font-medium">{active.otherName}</p>{active.productId && <a href={`/product/${active.productId}`} className="text-xs text-navy">Re: {active.productTitle}</a>}</div>
              <div className="flex gap-3 text-ink/40"><button onClick={block} aria-label="Block user" title="Block user" className="hover:text-danger"><Ban size={16} /></button><button onClick={report} aria-label="Report user" title="Report user" className="hover:text-danger"><Flag size={16} /></button></div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {messages.map(m => (
                <div key={m.id} className={`max-w-[75%] ${m.senderId === currentUserId ? "ml-auto text-right" : ""}`}>
                  <div className={`inline-block rounded-2xl px-4 py-2 text-left text-sm ${m.senderId === currentUserId ? "bg-navy text-white" : "bg-paper text-ink"}`}>{m.message}</div>
                  <p className="mt-0.5 text-[10px] text-ink/40">{new Date(m.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}{m.senderId === currentUserId && (m.read ? " · Read" : " · Sent")}</p>
                </div>
              ))}
              <div ref={bottom} />
            </div>
            <div className="px-4"><ErrorText message={err} />{note && <p className="text-xs text-verified">{note}</p>}</div>
            <form onSubmit={send} className="flex gap-2 p-4">
              <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder="Type a message..." className="flex-1 rounded-full border border-black/10 px-4 py-2.5 text-sm outline-none focus:border-navy/50" />
              <button className="rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white">Send</button>
            </form>
          </>
        ) : <p className="m-auto text-sm text-ink/40">Select a conversation</p>}
      </div>
    </div>
  );
}

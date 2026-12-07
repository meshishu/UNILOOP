"use client";

import { useRef, useState } from "react";
import { api, uploadFile } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Me } from "@/lib/types";
import { ErrorText, inputCls, primaryBtn } from "./Notice";

export default function SettingsForm({ me }: { me: Me }) {
  const { refresh } = useAuth();
  const [f, setF] = useState({ name: me.name, phone: me.phone ?? "", campus: me.campus ?? "" });
  const [photo, setPhoto] = useState(me.photoURL);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setMsg(null);
    try {
      let photoURL = photo;
      const picked = file.current?.files?.[0];
      if (picked) photoURL = await uploadFile(picked);
      await api("/users/me", { method: "PATCH", body: { name: f.name, phone: f.phone || null, campus: f.campus || null, photoURL } });
      setPhoto(photoURL); await refresh(); setMsg("Profile updated.");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not save"); }
  }
  return (
    <form onSubmit={save} className="mt-8 space-y-4 rounded-card border border-black/5 bg-white p-6">
      <ErrorText message={err} />{msg && <p className="rounded-lg bg-verified/10 px-3 py-2 text-xs text-verified">{msg}</p>}
      <div><label className="mb-1.5 block text-sm font-medium">Name</label><input required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} className={inputCls} /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Email</label><input disabled value={me.email} className={`${inputCls} opacity-60`} /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Phone</label><input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} className={inputCls} /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Campus / area</label><input value={f.campus} onChange={e => setF({ ...f, campus: e.target.value })} className={inputCls} /></div>
      <div><label className="mb-1.5 block text-sm font-medium">Profile photo</label><input ref={file} type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" /></div>
      <button className={primaryBtn}>Save changes</button>
    </form>
  );
}

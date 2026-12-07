"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { University } from "@/lib/types";
import { ErrorText, inputCls, primaryBtn } from "@/components/Notice";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [unis, setUnis] = useState<University[]>([]);
  const [f, setF] = useState({ name: "", email: "", password: "", universityId: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<University[]>("/universities").then(setUnis).catch(() => {}); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) { setError("Password must be 8+ characters with letters and numbers."); return; }
    setBusy(true);
    try { await register(f.name, f.email, f.password, f.universityId); router.push("/profile"); router.refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not create account"); }
    finally { setBusy(false); }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <div className="w-full rounded-card border border-black/5 bg-white p-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-ink/50">Free for everyone. Verify your university to unlock the Verified Student badge.</p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <ErrorText message={error} />
          <div><label className="mb-1.5 block text-sm font-medium text-ink">Full name</label><input required value={f.name} onChange={set("name")} className={inputCls} autoComplete="name" /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-ink">Email</label><input type="email" required value={f.email} onChange={set("email")} className={inputCls} autoComplete="email" /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-ink">University (optional)</label>
            <select value={f.universityId} onChange={set("universityId")} className={inputCls}><option value="">Not a student / prefer not to say</option>{unis.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
          <div><label className="mb-1.5 block text-sm font-medium text-ink">Password</label><input type="password" required value={f.password} onChange={set("password")} placeholder="At least 8 characters, letters + numbers" className={inputCls} autoComplete="new-password" /></div>
          <button disabled={busy} className={`${primaryBtn} w-full py-3`}>{busy ? "Creating account..." : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-ink/60">Already have an account? <Link href="/login" className="font-medium text-navy">Log in</Link></p>
      </div>
    </div>
  );
}

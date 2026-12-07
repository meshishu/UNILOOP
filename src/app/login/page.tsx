"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { ErrorText, inputCls, primaryBtn } from "@/components/Notice";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null); setBusy(true);
    try { await login(email, password); router.push("/profile"); router.refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Login failed"); }
    finally { setBusy(false); }
  }
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <div className="w-full rounded-card border border-black/5 bg-white p-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Welcome back</h1>
        <p className="mt-1 text-sm text-ink/50">Log in to your UNI LOOP account. Admins sign in here too.</p>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <ErrorText message={error} />
          <div><label className="mb-1.5 block text-sm font-medium text-ink">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@university.edu" className={inputCls} autoComplete="email" /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-ink">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className={inputCls} autoComplete="current-password" /></div>
          <div className="flex justify-end"><Link href="/forgot-password" className="text-xs text-navy">Forgot password?</Link></div>
          <button disabled={busy} className={`${primaryBtn} w-full py-3`}>{busy ? "Logging in..." : "Log in"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-ink/60">New to UNI LOOP? <Link href="/register" className="font-medium text-navy">Create an account</Link></p>
      </div>
    </div>
  );
}

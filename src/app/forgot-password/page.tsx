"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { ErrorText, inputCls, primaryBtn } from "@/components/Notice";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    try { await api("/auth/forgot-password", { body: { email } }); setSent(true); }
    catch (err) { setError(err instanceof Error ? err.message : "Request failed"); }
  }
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <div className="w-full rounded-card border border-black/5 bg-white p-8">
        <h1 className="font-display text-2xl font-semibold text-ink">Reset your password</h1>
        <p className="mt-1 text-sm text-ink/50">Enter your account email and we&apos;ll send a reset link.</p>
        {sent ? <p className="mt-6 rounded-lg bg-verified/10 px-4 py-3 text-sm text-verified">If an account exists for {email}, a reset link is on its way.</p> : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <ErrorText message={error} />
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@university.edu" className={inputCls} />
            <button className={`${primaryBtn} w-full py-3`}>Send reset link</button>
          </form>
        )}
        <p className="mt-6 text-center text-sm"><Link href="/login" className="font-medium text-navy">Back to login</Link></p>
      </div>
    </div>
  );
}

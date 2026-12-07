"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { ErrorText, inputCls, primaryBtn } from "@/components/Notice";

function Form() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    try { await api("/auth/reset-password", { body: { token, password } }); setDone(true); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not reset password"); }
  }
  return (
    <div className="w-full rounded-card border border-black/5 bg-white p-8">
      <h1 className="font-display text-2xl font-semibold text-ink">Choose a new password</h1>
      {done ? <p className="mt-6 rounded-lg bg-verified/10 px-4 py-3 text-sm text-verified">Password updated. <Link href="/login" className="font-medium underline">Log in</Link></p> : (
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <ErrorText message={error} />
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="New password (8+ chars, letters + numbers)" className={inputCls} autoComplete="new-password" />
          <button disabled={!token} className={`${primaryBtn} w-full py-3`}>Update password</button>
        </form>
      )}
    </div>
  );
}
export default function ResetPasswordPage() {
  return <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16"><Suspense><Form /></Suspense></div>;
}

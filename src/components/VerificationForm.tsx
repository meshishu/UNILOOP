"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, uploadFile } from "@/lib/api";
import type { University } from "@/lib/types";
import { ErrorText, inputCls, primaryBtn } from "./Notice";

export default function VerificationForm({ universities, defaultUniversityId }: { universities: University[]; defaultUniversityId?: string }) {
  const router = useRouter();
  const [f, setF] = useState({ universityId: defaultUniversityId ?? "", universityEmail: "", studentIdNumber: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    try {
      let documentPath: string | undefined;
      const doc = file.current?.files?.[0];
      if (doc) {
        if (doc.size > 5 * 1024 * 1024) throw new Error("Document must be under 5 MB");
        documentPath = await uploadFile(doc, true); // stored privately; only you and admins can view it
      }
      await api("/verification", { body: { ...f, documentPath } });
      router.refresh();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not submit"); }
    finally { setBusy(false); }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <ErrorText message={err} />
      <select required value={f.universityId} onChange={set("universityId")} className={inputCls}><option value="">Select your university</option>{universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <input required type="email" value={f.universityEmail} onChange={set("universityEmail")} placeholder="University email (e.g. name@lpu.in)" className={inputCls} />
      <input required minLength={4} value={f.studentIdNumber} onChange={set("studentIdNumber")} placeholder="Student ID / registration number" className={inputCls} />
      <div><label className="mb-1 block text-xs text-ink/50">ID card photo or PDF (optional, private — never shown publicly)</label>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="text-sm" /></div>
      <button disabled={busy} className={primaryBtn}>{busy ? "Submitting..." : "Submit for verification"}</button>
    </form>
  );
}

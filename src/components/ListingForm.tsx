"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Upload, X, ArrowLeft, ArrowRight } from "lucide-react";
import { api, assetUrl, uploadFile } from "@/lib/api";
import type { Category, Product, University } from "@/lib/types";
import { ErrorText, inputCls, primaryBtn, ghostBtn } from "./Notice";

const MAX_IMAGES = 8, MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function ListingForm({ categories, universities, initial }: { categories: Category[]; universities: University[]; initial?: Product }) {
  const router = useRouter();
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [f, setF] = useState({
    title: initial?.title ?? "", category: initial?.category ?? "", subcategory: initial?.subcategory ?? "", description: initial?.description ?? "",
    price: initial ? String(initial.price) : "", originalPrice: initial?.originalPrice ? String(initial.originalPrice) : "", condition: initial?.condition ?? "good",
    brand: initial?.brand ?? "", location: initial?.location ?? "", universityId: initial?.universityId ?? "", negotiable: initial?.negotiable ?? true,
  });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });

  async function addFiles(files: FileList | File[] | null) {
    if (!files) return; setErr(null);
    const list = Array.from(files).slice(0, MAX_IMAGES - images.length);
    for (const file of list) {
      if (!TYPES.includes(file.type)) { setErr(`${file.name}: only JPEG, PNG, WebP or GIF images are allowed.`); return; }
      if (file.size > MAX_MB * 1024 * 1024) { setErr(`${file.name}: images must be under ${MAX_MB} MB.`); return; }
    }
    setUploading(true);
    try { const urls: string[] = []; for (const file of list) urls.push(await uploadFile(file)); setImages(prev => [...prev, ...urls]); }
    catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    finally { setUploading(false); }
  }
  const move = (i: number, d: number) => setImages(prev => { const a = [...prev], j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });

  async function submit(status: "draft" | "active") {
    setErr(null);
    if (!images.length) { setErr("Add at least one photo."); return; }
    setBusy(true);
    const body: Record<string, unknown> = {
      title: f.title, category: f.category, description: f.description, price: Number(f.price), condition: f.condition, location: f.location,
      images, negotiable: f.negotiable, status,
      originalPrice: f.originalPrice ? Number(f.originalPrice) : (initial ? null : undefined),
      subcategory: f.subcategory || (initial ? null : undefined), brand: f.brand || (initial ? null : undefined),
      universityId: f.universityId || (initial ? null : undefined),
    };
    try {
      const r = initial ? await api<{ product: Product }>(`/products/${initial.id}`, { method: "PATCH", body })
                        : await api<{ product: Product }>("/products", { body });
      router.push(status === "draft" ? "/my-listings" : `/product/${r.product.id}`); router.refresh();
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not save listing"); }
    finally { setBusy(false); }
  }

  if (preview) return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <button onClick={() => setPreview(false)} className="mb-4 flex items-center gap-1 text-sm text-navy"><ArrowLeft size={14} /> Back to editing</button>
      <div className="overflow-hidden rounded-card border border-black/5 bg-white">
        {images[0] && <img src={assetUrl(images[0])} className="aspect-[4/3] w-full object-cover" alt="" />}
        <div className="p-5"><h2 className="font-display text-2xl font-semibold">{f.title || "Untitled"}</h2>
          <p className="mt-1 font-display text-xl">₹{Number(f.price || 0).toLocaleString("en-IN")}</p>
          <p className="mt-3 whitespace-pre-line text-sm text-ink/70">{f.description}</p>
          <p className="mt-3 text-xs text-ink/50">{f.location} · {f.condition}</p></div>
      </div>
      <div className="mt-4 flex gap-3"><button onClick={() => submit("active")} disabled={busy} className={primaryBtn}>Publish listing</button><button onClick={() => setPreview(false)} className={ghostBtn}>Keep editing</button></div>
      <div className="mt-3"><ErrorText message={err} /></div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">{initial ? "Edit listing" : "Sell an item"}</h1>
      <p className="mt-1 text-sm text-ink/50">Clear photos and an honest description sell faster.</p>
      <form className="mt-8 space-y-6" onSubmit={e => { e.preventDefault(); submit("active"); }}>
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">Photos <span className="font-normal text-ink/40">({images.length}/{MAX_IMAGES}) — first is the cover</span></label>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((src, i) => (
              <div key={src + i} className="group relative aspect-square overflow-hidden rounded-lg border border-black/10">
                <img src={assetUrl(src)} className="h-full w-full object-cover" alt="" />
                <button type="button" onClick={() => setImages(p => p.filter((_, x) => x !== i))} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white/90" aria-label="Remove photo"><X size={13} /></button>
                <div className="absolute bottom-1 left-1 flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} className="rounded-full bg-white/90 p-1" aria-label="Move left"><ArrowLeft size={11} /></button>
                  <button type="button" onClick={() => move(i, 1)} className="rounded-full bg-white/90 p-1" aria-label="Move right"><ArrowRight size={11} /></button>
                </div>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <div onDragOver={e => { e.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                   onClick={() => fileRef.current?.click()} className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-ink/40 hover:border-navy/40 ${dragOver ? "border-navy bg-navy/5" : "border-black/20"}`}>
                <Upload size={18} /><span className="px-1 text-center text-[11px]">{uploading ? "Uploading..." : "Drop or click to add"}</span>
                <input ref={fileRef} type="file" accept={TYPES.join(",")} multiple className="hidden" onChange={e => { addFiles(e.target.files); e.target.value = ""; }} />
              </div>
            )}
          </div>
          <p className="mt-1.5 text-xs text-ink/40">JPEG, PNG, WebP or GIF · up to {MAX_MB} MB each.</p>
        </div>

        <div><label className="mb-1.5 block text-sm font-medium">Title</label><input required minLength={3} maxLength={120} value={f.title} onChange={set("title")} placeholder="e.g. MacBook Air M1 (2020)" className={inputCls} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1.5 block text-sm font-medium">Category</label><select required value={f.category} onChange={set("category")} className={inputCls}><option value="">Select category</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
          <div><label className="mb-1.5 block text-sm font-medium">Subcategory (optional)</label><input value={f.subcategory} onChange={set("subcategory")} className={inputCls} /></div>
          <div><label className="mb-1.5 block text-sm font-medium">Condition</label><select value={f.condition} onChange={set("condition")} className={inputCls}>{[["new", "New"], ["like-new", "Like new"], ["good", "Good"], ["fair", "Fair"], ["used", "Used"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          <div><label className="mb-1.5 block text-sm font-medium">Brand (optional)</label><input value={f.brand} onChange={set("brand")} className={inputCls} /></div>
        </div>
        <div><label className="mb-1.5 block text-sm font-medium">Description</label><textarea required minLength={10} rows={5} value={f.description} onChange={set("description")} placeholder="Condition, age, what's included, why you're selling." className={inputCls} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1.5 block text-sm font-medium">Price (₹)</label><input required type="number" min={0} value={f.price} onChange={set("price")} className={inputCls} /></div>
          <div><label className="mb-1.5 block text-sm font-medium">Original price (optional)</label><input type="number" min={0} value={f.originalPrice} onChange={set("originalPrice")} className={inputCls} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink/70"><input type="checkbox" checked={f.negotiable} onChange={set("negotiable")} /> Price is negotiable (allows offers)</label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1.5 block text-sm font-medium">Location</label><input required value={f.location} onChange={set("location")} placeholder="City, State" className={inputCls} /></div>
          <div><label className="mb-1.5 block text-sm font-medium">University (optional)</label><select value={f.universityId} onChange={set("universityId")} className={inputCls}><option value="">{initial ? "No university" : "Use my profile university"}</option>{universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
        </div>
        <ErrorText message={err} />
        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <button type="button" disabled={busy || uploading} onClick={() => submit("draft")} className={`${ghostBtn} flex-1 py-3`}>Save draft</button>
          <button type="button" disabled={!images.length} onClick={() => setPreview(true)} className={`${ghostBtn} flex-1 py-3`}>Preview listing</button>
          <button disabled={busy || uploading} className={`${primaryBtn} flex-1 py-3`}>{busy ? "Saving..." : initial ? "Save & publish" : "Publish listing"}</button>
        </div>
      </form>
    </div>
  );
}

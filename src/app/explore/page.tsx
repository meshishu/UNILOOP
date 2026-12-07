import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import SearchBar from "@/components/SearchBar";
import { EmptyState, inputCls, primaryBtn } from "@/components/Notice";
import { getCategories, getUniversities, searchProducts, getWishlistIds } from "@/lib/server-api";

const CONDITIONS = [["new", "New"], ["like-new", "Like new"], ["good", "Good"], ["fair", "Fair"], ["used", "Used"]];
const SORTS = [["relevance", "Relevance"], ["newest", "Newest"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"], ["popular", "Most popular"]];
type SP = Record<string, string | string[] | undefined>;

export default async function ExplorePage({ searchParams }: { searchParams: SP }) {
  // Flatten params: repeated "cond" checkboxes -> API's comma-separated "condition".
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(searchParams)) flat[k] = Array.isArray(v) ? v.join(",") : v;
  if (flat.cond) { flat.condition = flat.cond; delete flat.cond; }
  const [data, categories, universities, saved] = await Promise.all([
    searchProducts({ ...flat, limit: "24" }), getCategories(), getUniversities(), getWishlistIds(),
  ]);
  const savedSet = new Set(saved);
  const q = flat.q ?? "";
  const selectedConds = (flat.condition ?? "").split(",").filter(Boolean);
  const page = data.page, pages = Math.max(Math.ceil(data.total / data.limit), 1);
  const pageHref = (p: number) => { const u = new URLSearchParams(Object.entries(flat).filter(([, v]) => v) as [string, string][]); u.set("page", String(p)); return `/explore?${u}`; };

  const filters = (
    <form action="/explore" className="space-y-5 text-sm">
      <input type="hidden" name="q" value={q} />
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Category</p>
        <select name="category" defaultValue={flat.category ?? ""} className={inputCls}>
          <option value="">All categories</option>
          {categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Price (₹)</p>
        <div className="flex gap-2">
          <input name="minPrice" defaultValue={flat.minPrice} placeholder="Min" inputMode="numeric" className={inputCls} />
          <input name="maxPrice" defaultValue={flat.maxPrice} placeholder="Max" inputMode="numeric" className={inputCls} />
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Condition</p>
        {CONDITIONS.map(([v, l]) => (
          <label key={v} className="flex items-center gap-2 py-1 text-ink/70">
            <input type="checkbox" name="cond" value={v} defaultChecked={selectedConds.includes(v)} /> {l}
          </label>
        ))}
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">University</p>
        <select name="university" defaultValue={flat.university ?? ""} className={inputCls}>
          <option value="">Any university</option>
          {universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Location</p>
        <input name="location" defaultValue={flat.location} placeholder="City or area" className={inputCls} />
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Listed within</p>
        <select name="listedWithinDays" defaultValue={flat.listedWithinDays ?? ""} className={inputCls}>
          <option value="">Any time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>
      </div>
      <label className="flex items-center gap-2 text-ink/70"><input type="checkbox" name="verifiedOnly" value="true" defaultChecked={flat.verifiedOnly === "true"} /> Verified sellers only</label>
      <label className="flex items-center gap-2 text-ink/70"><input type="checkbox" name="featured" value="true" defaultChecked={flat.featured === "true"} /> Featured only</label>
      <div>
        <p className="mb-2 text-xs font-medium uppercase text-ink/40">Sort by</p>
        <select name="sort" defaultValue={flat.sort ?? "relevance"} className={inputCls}>
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <button className={`${primaryBtn} w-full`}>Apply filters</button>
      <Link href={`/explore${q ? `?q=${encodeURIComponent(q)}` : ""}`} className="block text-center text-xs text-ink/50 hover:text-navy">Clear filters</Link>
    </form>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <SearchBar initialQuery={q} />
      <div className="mt-8 grid gap-8 md:grid-cols-[240px_1fr]">
        <aside>
          <details className="rounded-card border border-black/5 bg-white p-5 md:open" open>
            <summary className="flex cursor-pointer items-center gap-2 font-medium text-ink md:cursor-default"><SlidersHorizontal size={16} /> Filters</summary>
            <div className="mt-5">{filters}</div>
          </details>
        </aside>
        <div>
          <p className="mb-4 text-sm text-ink/60">{data.total} {data.total === 1 ? "result" : "results"} {q && <>for &ldquo;{q}&rdquo;</>}</p>
          {data.items.length === 0 ? (
            <EmptyState title="No listings found" body="Try a different search term, or clear some filters. Popular: laptop, books, cycle, mattress." />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-3">
              {data.items.map(p => <ProductCard key={p.id} product={p} saved={savedSet.has(p.id)} />)}
            </div>
          )}
          {pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3 text-sm">
              {page > 1 && <Link href={pageHref(page - 1)} className="rounded-full border border-black/10 px-4 py-2">Previous</Link>}
              <span className="text-ink/50">Page {page} of {pages}</span>
              {page < pages && <Link href={pageHref(page + 1)} className="rounded-full border border-black/10 px-4 py-2">Next</Link>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

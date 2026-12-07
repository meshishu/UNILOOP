"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SearchBar({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); router.push(`/explore?q=${encodeURIComponent(q)}`); }}
      className="flex w-full items-center gap-3 rounded-full border border-black/10 bg-white px-5 py-3 shadow-sm"
    >
      <Search size={18} className="text-ink/40" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for laptops, textbooks, bicycles..."
        className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40"
      />
      <button type="submit" className="shrink-0 rounded-full bg-navy px-5 py-2 text-sm font-medium text-white hover:bg-navy-dark">
        Search
      </button>
    </form>
  );
}

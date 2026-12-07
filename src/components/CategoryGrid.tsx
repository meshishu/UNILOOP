import Link from "next/link";
import * as Icons from "lucide-react";
import { getCategories } from "@/lib/server-api";

export default async function CategoryGrid() {
  const categories = await getCategories();
  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
      {categories.map((cat) => {
        const Icon = (Icons as any)[cat.icon] ?? Icons.Package;
        return (
          <Link key={cat.slug} href={`/category/${cat.slug}`} className="flex flex-col items-center gap-2 rounded-card border border-black/5 bg-white p-4 text-center transition hover:border-navy/30 hover:shadow-sm">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper text-navy"><Icon size={18} /></span>
            <span className="text-xs font-medium text-ink/80">{cat.name}</span>
          </Link>
        );
      })}
    </div>
  );
}

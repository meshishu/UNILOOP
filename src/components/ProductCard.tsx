import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { Product } from "@/lib/types";
import { assetUrl } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import WishlistButton from "./WishlistButton";

const conditionLabel: Record<string, string> = {
  "new": "New", "like-new": "Used — Like New", "good": "Used — Good", "fair": "Used — Fair", "used": "Used",
};

export default function ProductCard({ product, saved = false }: { product: Product; saved?: boolean }) {
  const discount = product.originalPrice ? Math.round(100 - (product.price / product.originalPrice) * 100) : null;
  const unavailable = product.status === "sold" || product.status === "reserved";

  return (
    <div className="group relative overflow-hidden rounded-card border border-black/5 bg-white transition hover:shadow-md">
      <Link href={`/product/${product.id}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-paper">
          <img src={assetUrl(product.images[0])} alt={product.title} className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${product.status === "sold" ? "grayscale" : ""}`} />
          {(product.featured || unavailable) && (
            <div className="absolute left-2 top-2 flex gap-1.5">
              {product.featured && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-semibold text-ink">Featured</span>}
              {unavailable && <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold capitalize text-white">{product.status}</span>}
            </div>
          )}
          {discount ? <span className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-medium text-white">{discount}% off</span> : null}
        </div>
        <div className="p-3">
          <h3 className="line-clamp-1 text-sm font-medium text-ink">{product.title}</h3>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-lg font-semibold text-ink">₹{product.price.toLocaleString("en-IN")}</span>
            {product.originalPrice && <span className="text-xs text-ink/40 line-through">₹{product.originalPrice.toLocaleString("en-IN")}</span>}
          </div>
          <p className="mt-1 text-xs text-ink/50">{conditionLabel[product.condition]}</p>
          <p className="mt-1 line-clamp-1 text-xs text-ink/50">{product.university ?? product.location}</p>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            {product.seller?.verified
              ? <span className="flex items-center gap-1 font-medium text-verified"><BadgeCheck size={13} /> Verified Student</span>
              : <span className="text-ink/30">Community seller</span>}
            <span className="text-ink/40">{timeAgo(product.createdAt)}</span>
          </div>
        </div>
      </Link>
      <WishlistButton productId={product.id} saved={saved} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink/60 hover:text-danger" />
    </div>
  );
}

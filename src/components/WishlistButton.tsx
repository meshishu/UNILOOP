"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

export default function WishlistButton({ productId, saved = false, className = "", label = false }: { productId: string; saved?: boolean; className?: string; label?: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(saved);
  const [busy, setBusy] = useState(false);

  async function toggle(e: React.MouseEvent) {
    e.preventDefault(); e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      await api(`/wishlist/${productId}`, { method: on ? "DELETE" : "POST", body: on ? undefined : {} });
      setOn(!on);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.push("/login");
    } finally { setBusy(false); }
  }
  return (
    <button onClick={toggle} aria-label={on ? "Remove from wishlist" : "Save to wishlist"} className={className}>
      <Heart size={label ? 15 : 16} className={on ? "fill-danger text-danger" : ""} />
      {label && <span>{on ? "Saved" : "Save"}</span>}
    </button>
  );
}

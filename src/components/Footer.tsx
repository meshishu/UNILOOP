import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-black/5 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <span className="font-display text-lg font-semibold text-ink">UNI LOOP</span>
            <p className="mt-2 max-w-xs text-sm text-ink/60">
              Buy. Sell. Connect. Around your campus.
            </p>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-ink">Marketplace</p>
            <ul className="space-y-2 text-ink/60">
              <li><Link href="/explore">Explore products</Link></li>
              <li><Link href="/sell">Sell something</Link></li>
              <li><Link href="/how-it-works">How it works</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-ink">Trust & safety</p>
            <ul className="space-y-2 text-ink/60">
              <li><Link href="/safety">Safety & trust</Link></li>
              <li><Link href="/help">Help / FAQ</Link></li>
              <li><Link href="/terms">Terms</Link></li>
              <li><Link href="/privacy">Privacy policy</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-3 font-medium text-ink">Company</p>
            <ul className="space-y-2 text-ink/60">
              <li><Link href="/about">About</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </div>
        </div>
        <p className="mt-10 text-xs text-ink/40">© 2026 UNI LOOP. All rights reserved.</p>
      </div>
    </footer>
  );
}

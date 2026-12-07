"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, Heart, Bell, MessageCircle, Plus, Menu, X, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import Avatar from "./Avatar";

export default function Navbar() {
  const { user, unread, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);

  async function handleLogout() {
    await logout(); setUserMenu(false); setMenuOpen(false); router.push("/"); router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 md:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-navy">
            <span className="absolute inset-1 rounded-full border-2 border-gold" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink">UNI LOOP</span>
        </Link>

        <form action="/explore" className="ml-auto hidden max-w-xl flex-1 items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 md:flex">
          <Search size={16} className="text-ink/40" />
          <input name="q" placeholder="Search laptops, books, cycles, a university..." className="w-full bg-transparent text-sm outline-none placeholder:text-ink/40" />
        </form>

        <nav className="ml-auto hidden items-center gap-5 md:flex">
          <Link href="/wishlist" className="text-ink/70 hover:text-navy" aria-label="Wishlist"><Heart size={20} /></Link>
          <Link href="/messages" className="text-ink/70 hover:text-navy" aria-label="Messages"><MessageCircle size={20} /></Link>
          <Link href="/notifications" className="relative text-ink/70 hover:text-navy" aria-label="Notifications">
            <Bell size={20} />
            {unread > 0 && <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-ink">{unread}</span>}
          </Link>
          <Link href="/sell" className="flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-medium text-white hover:bg-navy-dark"><Plus size={16} /> Sell</Link>
          {user ? (
            <div className="relative">
              <button onClick={() => setUserMenu(v => !v)} aria-label="Account menu"><Avatar name={user.name} src={user.photoURL} /></button>
              {userMenu && (
                <div className="absolute right-0 mt-2 w-52 rounded-card border border-black/5 bg-white p-2 text-sm shadow-lg" onClick={() => setUserMenu(false)}>
                  <p className="truncate px-3 py-1.5 text-xs text-ink/40">{user.email}</p>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/profile">My profile</Link>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/my-listings">My listings</Link>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/offers">Offers</Link>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/purchases">My purchases</Link>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/sales">My sales</Link>
                  <Link className="block rounded-md px-3 py-1.5 hover:bg-paper" href="/settings">Settings</Link>
                  {user.role === "admin" && <Link className="block rounded-md px-3 py-1.5 font-medium text-navy hover:bg-paper" href="/admin">Admin dashboard</Link>}
                  <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-danger hover:bg-paper"><LogOut size={14} /> Log out</button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="text-sm font-medium text-navy">Log in</Link>
          )}
        </nav>

        <button className="ml-auto md:hidden" onClick={() => setMenuOpen(v => !v)} aria-label="Menu">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      </div>

      {menuOpen && (
        <div className="border-t border-black/5 bg-white px-4 py-3 md:hidden" onClick={() => setMenuOpen(false)}>
          <form action="/explore" className="mb-3 flex items-center gap-2 rounded-full border border-black/10 px-4 py-2" onClick={e => e.stopPropagation()}>
            <Search size={16} className="text-ink/40" />
            <input name="q" placeholder="Search UNI LOOP" className="w-full bg-transparent text-sm outline-none" />
          </form>
          <div className="flex flex-col gap-3 text-sm">
            <Link href="/explore">Explore</Link>
            <Link href="/sell">Sell an item</Link>
            <Link href="/wishlist">Wishlist</Link>
            <Link href="/messages">Messages</Link>
            <Link href="/offers">Offers</Link>
            <Link href="/notifications">Notifications {unread > 0 && `(${unread})`}</Link>
            {user ? (
              <>
                <Link href="/profile">Profile</Link>
                <Link href="/my-listings">My listings</Link>
                <Link href="/purchases">My purchases</Link>
                <Link href="/sales">My sales</Link>
                <Link href="/settings">Settings</Link>
                {user.role === "admin" && <Link href="/admin" className="font-medium text-navy">Admin dashboard</Link>}
                <button onClick={handleLogout} className="text-left text-danger">Log out</button>
              </>
            ) : <Link href="/login" className="font-medium text-navy">Log in / Sign up</Link>}
          </div>
        </div>
      )}
    </header>
  );
}

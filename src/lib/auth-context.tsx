"use client";

// Session auth against the UNI LOOP backend (HttpOnly cookie, scrypt-hashed
// passwords, server-side sessions). No tokens are ever stored in JS-readable storage.
import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { api } from "./api";
import type { Me } from "./types";

interface AuthContextValue {
  user: Me | null;
  loading: boolean;
  unread: number;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, universityId?: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const { user } = await api<{ user: Me | null }>("/auth/me");
      setUser(user);
      if (user) setUnread((await api<{ unread: number }>("/me/notifications")).unread);
      else setUnread(0);
    } catch { setUser(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const value: AuthContextValue = {
    user, loading, unread, refresh,
    async login(email, password) { await api("/auth/login", { body: { email, password } }); await refresh(); },
    async register(name, email, password, universityId) {
      await api("/auth/register", { body: { name, email, password, universityId: universityId || undefined } });
      await refresh();
    },
    async logout() { await api("/auth/logout", { method: "POST", body: {} }); setUser(null); setUnread(0); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

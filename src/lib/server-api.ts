// Server-component API client: forwards the visitor's session cookie to the backend.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { API_URL, ApiError } from "./api";
import type {
  Me, Product, ProductPage, Category, University, PublicUser, ReviewRow, ConversationSummary,
  OfferRow, TxRow, AppNotification,
} from "./types";

async function sget<T>(path: string, auth = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (auth) {
    const c = cookies().get("uniloop_session");
    if (c) headers.Cookie = `uniloop_session=${c.value}`;
  }
  let res: Response;
  try { res = await fetch(API_URL + path, { headers, cache: "no-store" }); }
  catch { throw new ApiError(503, "The UNI LOOP API is not reachable. Start it with `npm run backend`."); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "Request failed");
  return data as T;
}
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try { return await p; } catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
}
async function authed<T>(p: Promise<T>): Promise<T> {
  try { return await p; } catch (e) { if (e instanceof ApiError && e.status === 401) redirect("/login"); throw e; }
}
const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

// ---- public ----
export const getCategories = () => sget<Category[]>("/categories");
export const getUniversities = () => sget<University[]>("/universities");
export const getFeaturedProducts = (limit = 8) => sget<ProductPage>(`/products?featured=true&limit=${limit}`).then(r => r.items);
export const getRecentProducts = (limit = 8) => sget<ProductPage>(`/products?sort=newest&limit=${limit}`).then(r => r.items);
export const searchProducts = (params: Record<string, string | undefined>) => sget<ProductPage>(`/products${qs(params)}`);
export const getProductsByCategory = (slug: string) => sget<ProductPage>(`/products?category=${encodeURIComponent(slug)}&limit=60`).then(r => r.items);
export const getProduct = (id: string) => orNull(sget<{ product: Product }>(`/products/${encodeURIComponent(id)}`, true)).then(r => r?.product ?? null);
export const getSimilarProducts = (id: string) => sget<{ items: Product[] }>(`/products/${encodeURIComponent(id)}/similar`).then(r => r.items);
export const getSellerListings = (sellerId: string) => sget<ProductPage>(`/products?seller=${encodeURIComponent(sellerId)}&limit=12`).then(r => r.items);
export const getUserProfile = (id: string) => orNull(sget<{ user: PublicUser; activeListings: number; reviews: ReviewRow[] }>(`/users/${encodeURIComponent(id)}`));
export const getAdsFeed = () => sget<{ items: { id: string; title: string; image: string; destination: string }[] }>("/advertisements").then(r => r.items);

// ---- authenticated ----
export const getMe = () => sget<{ user: Me | null }>("/auth/me", true).then(r => r.user);
export async function requireUser(): Promise<Me> { const u = await getMe(); if (!u) redirect("/login"); return u; }
export async function requireAdmin(): Promise<Me> { const u = await requireUser(); if (u.role !== "admin") redirect("/login"); return u; }

export const getMyListings = () => authed(sget<{ items: Product[] }>("/me/listings", true)).then(r => r.items);
export const getMyWishlist = () => authed(sget<{ items: Product[] }>("/me/wishlist", true)).then(r => r.items);
export const getWishlistIds = async (): Promise<string[]> => {
  try { return (await sget<{ items: Product[] }>("/me/wishlist", true)).items.map(p => p.id); } catch { return []; }
};
export const getMyConversations = () => authed(sget<{ items: ConversationSummary[] }>("/conversations", true)).then(r => r.items);
export const getMyOffers = () => authed(sget<{ items: OfferRow[] }>("/me/offers", true)).then(r => r.items);
export const getMyPurchases = () => authed(sget<{ items: TxRow[] }>("/me/purchases", true)).then(r => r.items);
export const getMySales = () => authed(sget<{ items: TxRow[] }>("/me/sales", true)).then(r => r.items);
export const getMyNotifications = () => authed(sget<{ items: AppNotification[]; unread: number }>("/me/notifications", true));
export const getMyVerification = () => authed(sget<{ requests: { id: string; status: string; adminComment?: string; createdAt: string }[] }>("/verification/me", true)).then(r => r.requests);

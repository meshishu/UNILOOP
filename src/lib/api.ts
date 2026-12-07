// Browser-side API client. The session is an HttpOnly cookie set by the backend,
// so every request must include credentials.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
export const ASSET_URL = API_URL.replace(/\/api\/?$/, "");

export class ApiError extends Error {
  status: number; details?: any;
  constructor(status: number, message: string, details?: any) { super(message); this.status = status; this.details = details; }
}

/** Uploaded files live on the API host; remote (https) images are used as-is. */
export function assetUrl(u?: string) {
  if (!u) return "";
  return u.startsWith("/uploads/") ? ASSET_URL + u : u;
}

export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; raw?: BodyInit; headers?: Record<string, string> } = {},
): Promise<T> {
  const res = await fetch(API_URL + path, {
    method: opts.method ?? (opts.body !== undefined || opts.raw ? "POST" : "GET"),
    credentials: "include",
    headers: { ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}), ...opts.headers },
    body: opts.raw ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "Something went wrong", data?.details);
  return data as T;
}

export async function uploadFile(file: File, isPrivate = false): Promise<string> {
  const r = await api<{ url?: string; path?: string }>(`/uploads${isPrivate ? "?private=1" : ""}`, {
    raw: file, headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  return (r.url ?? r.path) as string;
}

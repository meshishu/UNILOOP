export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-card border border-dashed border-black/15 bg-white p-16 text-center">
      <p className="font-medium text-ink">{title}</p>
      {body && <p className="mt-1 text-sm text-ink/50">{body}</p>}
    </div>
  );
}
export function ErrorText({ message }: { message: string | null }) {
  return message ? <p className="rounded-lg bg-danger/10 px-3 py-2 text-xs text-danger">{message}</p> : null;
}
export const inputCls = "w-full rounded-lg border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-navy/50";
export const primaryBtn = "rounded-full bg-navy px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-dark disabled:opacity-60";
export const ghostBtn = "rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-ink hover:border-navy/40 disabled:opacity-60";

import { assetUrl } from "@/lib/api";

export default function Avatar({ name, src, size = 36 }: { name: string; src?: string; size?: number }) {
  const style = { width: size, height: size };
  if (src) return <img src={assetUrl(src)} alt={name} style={style} className="shrink-0 rounded-full object-cover ring-2 ring-white" />;
  return (
    <span style={style} className="flex shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white ring-2 ring-white">
      {name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}

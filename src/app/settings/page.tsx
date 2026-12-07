import SettingsForm from "@/components/SettingsForm";
import { requireUser } from "@/lib/server-api";

export default async function SettingsPage() {
  const me = await requireUser();
  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Account settings</h1>
      <p className="mt-1 text-sm text-ink/50">Your email and verification status can&apos;t be edited here.</p>
      <SettingsForm me={me} />
    </div>
  );
}

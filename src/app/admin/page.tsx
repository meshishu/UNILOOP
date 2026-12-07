import AdminPanel from "@/components/AdminPanel";
import { requireAdmin } from "@/lib/server-api";

// Server-side gate: non-admins are redirected. The API enforces admin role on every
// /admin/* endpoint independently, so this is UX, not the security boundary.
export default async function AdminPage() {
  await requireAdmin();
  return <AdminPanel />;
}

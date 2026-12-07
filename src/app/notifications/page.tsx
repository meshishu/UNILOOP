import NotificationsList from "@/components/NotificationsList";
import { getMyNotifications } from "@/lib/server-api";

export default async function NotificationsPage() {
  const { items } = await getMyNotifications();
  return <NotificationsList items={items} />;
}

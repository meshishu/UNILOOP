import ChatPanel from "@/components/ChatPanel";
import { getMyConversations, requireUser } from "@/lib/server-api";

export default async function MessagesPage({ searchParams }: { searchParams: { c?: string } }) {
  const me = await requireUser();
  const conversations = await getMyConversations();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <h1 className="font-display text-3xl font-semibold text-ink">Messages</h1>
      <div className="mt-6"><ChatPanel conversations={conversations} currentUserId={me.id} initialId={searchParams.c} /></div>
    </div>
  );
}

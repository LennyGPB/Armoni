import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";

import { BrainChat } from "@/components/brain/brain-chat";
import { ConversationActions } from "@/components/brain/conversation-actions";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { BRAIN_DAILY_LIMIT, getConversation, questionsToday } from "@/lib/brain/service";
import { getUserClock } from "@/lib/daily/clock";
import { BackBlob } from "@/modules/budget/components/back-link";

/** Une conversation avec son cerveau : l'historique, puis on continue. */
export default async function BrainConversationPage({
  params,
}: PageProps<"/brain/[conversationId]">) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { conversationId } = await params;

  const [t, conversation, clock] = await Promise.all([
    getTranslations("brain"),
    getConversation(userId, conversationId),
    getUserClock(userId),
  ]);
  if (!conversation) notFound();
  const used = await questionsToday(clock);

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <header className="mb-8 flex items-center gap-3">
        <BackBlob href="/brain" label={t("back")} />
        <ConversationActions
          id={conversation.id}
          title={conversation.title}
          afterDelete="/brain"
          className="min-w-0 flex-1"
          titleClassName="font-display text-lg font-semibold"
        >
          <h1 className="truncate font-display text-lg font-semibold tracking-tight">
            {conversation.title}
          </h1>
        </ConversationActions>
      </header>
      <BrainChat
        conversationId={conversation.id}
        initialMessages={conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          sources: message.sources,
          actions: message.actions,
        }))}
        suggestions={[]}
        remaining={Math.max(0, BRAIN_DAILY_LIMIT - used)}
      />
    </div>
  );
}

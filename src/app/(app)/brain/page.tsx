import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { BrainChat } from "@/components/brain/brain-chat";
import { ConversationActions } from "@/components/brain/conversation-actions";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { HistoryIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION, SectionHeader } from "@/components/ui/section-header";
import { auth } from "@/lib/auth";
import { loadBrainDataset } from "@/lib/brain/dataset.server";
import { BRAIN_DAILY_LIMIT, listConversations, questionsToday } from "@/lib/brain/service";
import { suggestionsFor, type Suggestion } from "@/lib/brain/suggestions";
import { getUserClock } from "@/lib/daily/clock";
import { localTime } from "@/lib/daily/day";

/** « Mon cerveau » : demander à ses données, et retrouver ses conversations. */
export default async function BrainPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const t = await getTranslations("brain");

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <header className="mb-8 flex items-center gap-4">
        <FluidEntity size="md" lively className="size-16" />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t("askTitle")}</h1>
          <p className="text-sm text-muted">{t("askHint")}</p>
        </div>
      </header>
      <Suspense fallback={<ChatSkeleton />}>
        <NewChat userId={userId} />
      </Suspense>
    </div>
  );
}

async function NewChat({ userId }: { userId: string }) {
  const t = await getTranslations("brain");
  const clock = await getUserClock(userId);
  const [ds, used] = await Promise.all([loadBrainDataset(clock), questionsToday(clock)]);
  const hour = Number(localTime(new Date(), clock.timeZone).slice(0, 2));
  const text = (suggestion: Suggestion) => {
    switch (suggestion.key) {
      case "habitStreak":
        return t("suggestions.habitStreak", { habit: suggestion.habit });
      case "nextBook":
        return t("suggestions.nextBook", { book: suggestion.book });
      case "tripPrep":
        return t("suggestions.tripPrep", { trip: suggestion.trip });
      default:
        return t(`suggestions.${suggestion.key}`);
    }
  };

  return (
    <BrainChat
      conversationId={null}
      initialMessages={[]}
      suggestions={suggestionsFor(ds, hour).map(text)}
      remaining={Math.max(0, BRAIN_DAILY_LIMIT - used)}
    >
      <Suspense fallback={null}>
        <Conversations userId={userId} />
      </Suspense>
    </BrainChat>
  );
}

async function Conversations({ userId }: { userId: string }) {
  const [t, format, conversations] = await Promise.all([
    getTranslations("brain"),
    getFormatter(),
    listConversations(userId),
  ]);
  return (
    <section aria-labelledby="brain-conversations" className="flex flex-col gap-4">
      <SectionHeader
        id="brain-conversations"
        title={t("conversations")}
        action={
          <Link href="/dumps" className={SECTION_ACTION}>
            <HistoryIcon />
            {t("history")}
          </Link>
        }
      />
      {conversations.length === 0 ? (
        <p className="text-sm text-muted">{t("noConversations")}</p>
      ) : (
        <ul className="flex flex-col rounded-4xl bg-surface/70 p-2 inset-shadow-glass">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <ConversationActions
                id={conversation.id}
                title={conversation.title}
                className="rounded-3xl py-1 pr-1 pl-2"
                titleClassName="text-sm"
              >
                <Link
                  href={`/brain/${conversation.id}`}
                  className="flex min-w-0 flex-col gap-0.5 rounded-3xl px-3 py-2 outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="truncate text-sm font-medium text-fg">{conversation.title}</span>
                  <span className="text-xs text-muted tabular-nums">
                    {format.relativeTime(conversation.updatedAt)} ·{" "}
                    {t("messages", { count: conversation._count.messages })}
                  </span>
                </Link>
              </ConversationActions>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ChatSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-2.5">
      {["w-64", "w-72", "w-56"].map((width) => (
        <span key={width} className={`h-10 ${width} animate-pulse rounded-3xl bg-surface`} />
      ))}
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { BrainChat } from "@/components/brain/brain-chat";
import { ConversationActions } from "@/components/brain/conversation-actions";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { BrainIcon, HistoryIcon } from "@/components/ui/icons";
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
      {/* L'entité au centre : on parle à son cerveau. */}
      <header className="mb-10 flex flex-col items-center gap-5 pt-2 text-center">
        <div className="relative grid place-items-center">
          <span
            aria-hidden
            className="absolute size-44 animate-blob rounded-blob bg-accent/8 motion-reduce:animate-none"
          />
          <FluidEntity size="lg" lively listening className="size-28">
            {/* Le cerveau, embossé dans la matière : une ombre en creux, puis le trait nacré. */}
            <BrainIcon className="col-start-1 row-start-1 size-12 translate-x-px translate-y-0.5 text-black/25" />
            <BrainIcon className="col-start-1 row-start-1 size-12 text-white/90" />
          </FluidEntity>
        </div>
        <div className="flex max-w-sm flex-col gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">
            {t("askTitle")}
          </h1>
          <p className="text-sm text-pretty text-muted">{t("askHint")}</p>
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
        <ul className="flex flex-col divide-y divide-fg/6 rounded-4xl bg-surface/70 p-2 inset-shadow-glass">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <ConversationActions
                id={conversation.id}
                title={conversation.title}
                className="py-1 pr-1 pl-1"
                titleClassName="text-sm"
              >
                <Link
                  href={`/brain/${conversation.id}`}
                  className="group flex min-w-0 items-center gap-3 rounded-3xl px-3 py-2.5 transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {/* Une goutte par conversation, qui s'anime au survol. */}
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rotate-45 rounded-drop bg-accent/60 transition-transform duration-300 group-hover:scale-125 group-hover:bg-accent"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium text-fg">
                      {conversation.title}
                    </span>
                    <span className="text-xs text-muted tabular-nums">
                      {format.relativeTime(conversation.updatedAt)} ·{" "}
                      {t("messages", { count: conversation._count.messages })}
                    </span>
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
    <div aria-hidden className="flex flex-col gap-2">
      <span className="h-14 border-b border-fg/10" />
      <div className="flex gap-2 overflow-hidden pt-2">
        {["w-44", "w-36", "w-52"].map((width) => (
          <span
            key={width}
            className={`h-9 shrink-0 animate-pulse rounded-full bg-fg/6 ${width}`}
          />
        ))}
      </div>
    </div>
  );
}

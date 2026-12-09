import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { BrainChat } from "@/components/brain/brain-chat";
import { ConversationActions } from "@/components/brain/conversation-actions";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { ShowMoreList } from "@/components/ui/show-more-list";
import { ArrowRightIcon, BrainIcon, HistoryIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SECTION_ACTION } from "@/components/ui/section-header";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import type { BrainDoc, DocKind } from "@/lib/brain/dataset";
import { loadBrainDataset } from "@/lib/brain/dataset.server";
import { BRAIN_DAILY_LIMIT, listConversations, questionsToday } from "@/lib/brain/service";
import { suggestionsFor, type Suggestion } from "@/lib/brain/suggestions";
import { getUserClock } from "@/lib/daily/clock";
import { localTime } from "@/lib/daily/day";
import { cn } from "@/lib/utils";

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
      {/* L'entité, compacte : le champ reste visible dès l'ouverture. */}
      <header className="mb-6 flex flex-col items-center gap-3 text-center">
        <div className="relative grid place-items-center">
          <span
            aria-hidden
            className="absolute size-24 animate-blob rounded-blob bg-accent/8 motion-reduce:animate-none"
          />
          <FluidEntity size="md" lively listening className="size-16">
            {/* Le cerveau, embossé dans la matière : une ombre en creux, puis le trait nacré. */}
            <BrainIcon className="col-start-1 row-start-1 size-7 translate-x-px translate-y-0.5 text-black/25" />
            <BrainIcon className="col-start-1 row-start-1 size-7 text-white/90" />
          </FluidEntity>
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">
          {t("askTitle")}
        </h1>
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
      suggestions={suggestionsFor(ds, hour).slice(0, 3).map(text)}
      remaining={Math.max(0, BRAIN_DAILY_LIMIT - used)}
    >
      <div className="flex flex-col">
        <LinkedBlocks>
          <Suspense fallback={null}>
            <Conversations userId={userId} />
          </Suspense>
          <Memory
            dumps={count(ds.docs, ["dump"])}
            notes={count(ds.docs, ["note", "thought"])}
            quotes={count(ds.docs, ["quote"])}
          />
        </LinkedBlocks>
      </div>
    </BrainChat>
  );
}

const count = (docs: BrainDoc[], kinds: DocKind[]) =>
  docs.filter((doc) => kinds.includes(doc.kind)).length;

/** Les conversations passées : les 5 dernières, le reste en dépliant. Rien s'il n'y en a pas. */
async function Conversations({ userId }: { userId: string }) {
  const [t, format, conversations] = await Promise.all([
    getTranslations("brain"),
    getFormatter(),
    listConversations(userId),
  ]);
  if (conversations.length === 0) return null;
  return (
    <ToneBlock
      tone="entity"
      icon={HistoryIcon}
      title={t("conversations")}
      titleId="brain-conversations"
      aside={<span className="text-sm text-muted tabular-nums">{conversations.length}</span>}
      className="flex flex-col pb-3"
    >
      <ShowMoreList
        moreLabel={t("conversationsAll")}
        lessLabel={t("conversationsLess")}
        className="-mx-2 flex flex-col pt-2"
      >
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <ConversationActions
              id={conversation.id}
              title={conversation.title}
              className="py-0.5 pr-0 pl-0"
              titleClassName="text-sm"
            >
              <Link
                href={`/brain/${conversation.id}`}
                className="flex min-w-0 flex-col gap-0.5 rounded-3xl px-2 py-2 transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent"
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
      </ShowMoreList>
    </ToneBlock>
  );
}

/** Ce que le cerveau contient : quelques chiffres, et l'historique des dumps. */
async function Memory({ dumps, notes, quotes }: { dumps: number; notes: number; quotes: number }) {
  const t = await getTranslations("brain");
  const parts = [
    dumps > 0 ? t("memoryCounts.dumps", { count: dumps }) : null,
    notes > 0 ? t("memoryCounts.notes", { count: notes }) : null,
    quotes > 0 ? t("memoryCounts.quotes", { count: quotes }) : null,
  ].filter((part): part is string => part !== null);
  return (
    <ToneBlock
      tone="entity"
      icon={BrainIcon}
      title={t("memoryTitle")}
      titleId="brain-memory"
      className="flex flex-col gap-3 pb-4"
    >
      <p className="text-sm text-soft tabular-nums">
        {parts.length > 0 ? parts.join(" · ") : t("memoryEmpty")}
      </p>
      {dumps > 0 ? (
        <Link href="/dumps" className={cn(SECTION_ACTION, "self-start")}>
          {t("memoryOpen")}
          <ArrowRightIcon />
        </Link>
      ) : null}
    </ToneBlock>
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

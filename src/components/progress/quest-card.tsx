import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { BlobCheck } from "@/components/ui/blob-check";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import type { QuestView } from "@/lib/progress/service";
import { cn } from "@/lib/utils";

import { questGoal, questTitle } from "./quest-text";

const ROW =
  "flex rounded-2xl outline-none transition-colors hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none";

/**
 * Une quête, à plat : l'objectif, la récompense en face, la jauge dessous. Réussie, elle se
 * plie en une ligne cochée. Mène au détail.
 */
export async function QuestCard({ quest }: { quest: QuestView }) {
  const t = await getTranslations("progress");
  const { state } = quest;

  if (state.done)
    return (
      <Link
        href={`/progress/quests/${quest.id}`}
        aria-label={`${questTitle(t, quest)} · ${t("quests.done")}`}
        className={cn(ROW, "-mx-2 items-center gap-2 px-2 py-0.5")}
      >
        <BlobCheck tone="entity" done className="-ml-2 size-9" />
        <span className="min-w-0 flex-1 truncate text-sm text-muted line-through decoration-fg/30">
          {questGoal(t, quest)}
        </span>
        <span className="shrink-0 text-xs font-semibold text-accent tabular-nums">
          {t("quests.reward", { xp: quest.xp })}
        </span>
      </Link>
    );

  return (
    <Link
      href={`/progress/quests/${quest.id}`}
      className={cn(ROW, "-mx-2 flex-col gap-2 px-2 py-2", state.failed && "opacity-55")}
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-sm font-medium text-fg">{questGoal(t, quest)}</span>
        <span className="shrink-0 text-xs font-semibold text-accent tabular-nums">
          {t("quests.reward", { xp: quest.xp })}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <LiquidProgress
          value={state.value}
          max={state.target}
          size="sm"
          label={questTitle(t, quest)}
          valueText={t("quests.progress", { value: state.value, target: state.target })}
        />
        <span className="shrink-0 text-xs text-muted tabular-nums">
          {state.failed ? t("quests.failed") : `${state.value}/${state.target}`}
        </span>
      </span>
    </Link>
  );
}

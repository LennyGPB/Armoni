import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { CheckIcon } from "@/components/ui/icons";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import type { QuestView } from "@/lib/progress/service";
import { cn } from "@/lib/utils";

import { questGoal, questTitle } from "./quest-text";

/** Carte d'une quête : titre, objectif, jauge liquide, récompense. Mène au détail. */
export async function QuestCard({ quest }: { quest: QuestView }) {
  const t = await getTranslations("progress");
  const { state } = quest;
  return (
    <Link
      href={`/progress/quests/${quest.id}`}
      className="group flex flex-col gap-3 rounded-3xl border border-fg/10 p-4 transition-[scale,border-color] duration-200 outline-none hover:border-accent/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] motion-reduce:transition-none"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="font-display text-base font-semibold tracking-tight">
            {questTitle(t, quest)}
          </h3>
          <p className="text-sm text-soft">{questGoal(t, quest)}</p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums",
            state.done ? "bg-accent text-on-accent" : "bg-accent/12 text-accent",
          )}
        >
          {state.done ? <CheckIcon className="size-3.5" /> : null}
          {t("quests.reward", { xp: quest.xp })}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <LiquidProgress
          value={state.value}
          max={state.target}
          size="sm"
          label={questTitle(t, quest)}
          valueText={t("quests.progress", { value: state.value, target: state.target })}
          className={cn(state.failed && "opacity-50")}
        />
        <span className="shrink-0 text-xs font-medium text-muted tabular-nums">
          {state.done
            ? t("quests.done")
            : state.failed
              ? t("quests.failed")
              : `${state.value}/${state.target}`}
        </span>
      </div>
    </Link>
  );
}

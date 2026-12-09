import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";

import { cn } from "@/lib/utils";

import { describeFrequency } from "../format";
import type { HabitView } from "../service";
import { HabitDelete } from "./habit-delete";

/**
 * Une habitude, en ligne : son nom, puis en petit la fréquence et la série en cours ; une
 * corbeille à droite pour la supprimer. Le détail (calendrier, régularité, jokers) est sur sa fiche.
 */
export async function HabitCard({ habit }: { habit: HabitView }) {
  const [t, locale] = await Promise.all([getTranslations("routines"), getLocale()]);
  const paused = habit.status === "PAUSED";
  const detail = paused
    ? [t("paused")]
    : [
        describeFrequency(habit, (key, values) => t(key, values), locale),
        habit.streak.current > 0
          ? t(habit.streak.unit === "weeks" ? "streakUnitWeeks" : "streakUnitDays", {
              count: habit.streak.current,
            })
          : null,
      ];

  return (
    <div className="-mx-2 flex items-center gap-1">
      <Link
        href={`/routines/${habit.id}`}
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-0.5 rounded-2xl px-2 py-2.5 transition-colors outline-none hover:bg-fg/4 focus-visible:outline-2 focus-visible:outline-accent motion-reduce:transition-none",
          paused && "opacity-60",
        )}
      >
        <span className="line-clamp-2 leading-snug text-fg">{habit.name}</span>
        <span className="truncate text-xs text-muted">{detail.filter(Boolean).join(" · ")}</span>
      </Link>
      <HabitDelete habitId={habit.id} name={habit.name} />
    </div>
  );
}

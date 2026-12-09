import Link from "next/link";
import type { CSSProperties } from "react";
import { getLocale, getTranslations } from "next-intl/server";

import { ArrowRightIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

import { describeFrequency } from "../format";
import type { HabitView } from "../service";
import type { DayStatus } from "../streak";
import { JOKERS_PER_MONTH } from "../types";

/** Seule valeur dynamique autorisée en inline : le niveau du liquide, consommé par `h-(--fill)`. */
type FillStyle = CSSProperties & { "--fill": string };

const DROP: Record<DayStatus, string> = {
  done: "bg-module-routine",
  joker: "border-2 border-module-routine",
  missed: "bg-fg/15",
  off: "bg-fg/6",
  pending: "border-2 border-dashed border-module-routine",
};

/**
 * Carte d'une habitude (rangée horizontale), comme les cartes modules de l'accueil (bordure seule) :
 * un liquide monte selon la régularité sur 30 jours (deux vagues), la série en grand,
 * les jokers, et la semaine écoulée en une ligne de gouttes.
 */
export async function HabitCard({ habit }: { habit: HabitView }) {
  const [t, locale] = await Promise.all([getTranslations("routines"), getLocale()]);
  const paused = habit.status === "PAUSED";
  const percent = Math.round(habit.regularity * 100);
  const style: FillStyle = { "--fill": `${percent}%` };
  const week = habit.calendar.slice(-7);

  return (
    <Link
      href={`/routines/${habit.id}`}
      style={style}
      className={cn(
        // Pas de fond : une bordure à la couleur du module (et le liquide qui monte), comme à l'accueil.
        "group relative isolate flex h-64 flex-col justify-between overflow-hidden rounded-4xl border border-module-routine/30 bg-transparent p-5",
        "transition-[border-color,scale] duration-200 outline-none hover:border-fg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] motion-reduce:transition-none",
        paused && "opacity-70",
      )}
    >
      {/* Liquide : régularité sur 30 jours, deux vagues décalées. */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-(--fill) bg-module-routine/15 transition-[height] duration-700 ease-out motion-reduce:transition-none"
      >
        <svg
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          className="absolute bottom-full left-0 -mb-px h-5 w-[200%] animate-wave fill-current text-module-routine opacity-25 [animation-direction:reverse] [animation-duration:4.5s] motion-reduce:animate-none"
        >
          <path d="M0 4Q25 12 50 4T100 4T150 4T200 4V12H0Z" />
        </svg>
        <svg
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          className="absolute bottom-full left-0 -mb-px h-4 w-[200%] animate-wave fill-current text-module-routine opacity-15 [animation-duration:3s] motion-reduce:animate-none"
        >
          <path d="M0 6Q25 0 50 6T100 6T150 6T200 6V12H0Z" />
        </svg>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="line-clamp-2 font-display text-lg leading-tight font-semibold tracking-tight">
            {habit.name}
          </p>
          <p className="truncate text-xs text-muted">
            {paused
              ? t("paused")
              : [
                  describeFrequency(habit, (key, values) => t(key, values), locale),
                  habit.targetMinutes ? t("minutes", { count: habit.targetMinutes }) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
          </p>
        </div>
        <ArrowRightIcon className="mt-0.5 size-4 shrink-0 text-module-routine transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col">
            <span className="font-display text-5xl leading-none font-semibold text-module-routine tabular-nums">
              {habit.streak.current}
            </span>
            <span className="mt-1 text-xs text-soft">
              {t(habit.streak.unit === "weeks" ? "streakUnitWeeks" : "streakUnitDays", {
                count: habit.streak.current,
              })}
            </span>
          </div>
          {/* Jokers restants : une goutte en contour par joker. */}
          <span
            role="img"
            aria-label={t("jokers", { count: habit.streak.jokersLeft })}
            className="mb-1 flex gap-1.5"
          >
            {Array.from({ length: JOKERS_PER_MONTH }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "size-2.5 rotate-45 rounded-drop",
                  i < habit.streak.jokersLeft ? "border-2 border-module-routine" : "bg-fg/15",
                )}
              />
            ))}
          </span>
        </div>

        {/* La semaine écoulée, en une ligne de gouttes (aujourd'hui à droite). */}
        <div className="flex items-center justify-between">
          <ol aria-label={t("calendarLabel", { name: habit.name })} className="flex gap-2">
            {week.map(({ day, status }) => (
              <li key={day}>
                <span
                  aria-hidden
                  className={cn("block size-3 rotate-45 rounded-drop", DROP[status])}
                />
              </li>
            ))}
          </ol>
          <span className="text-xs text-muted tabular-nums">
            {t("regularityShort", { percent })}
          </span>
        </div>
      </div>
    </Link>
  );
}

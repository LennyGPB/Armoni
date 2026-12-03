import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { z } from "zod";

import { WaveDivider } from "@/components/daily/wave-divider";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { briefContentSchema } from "@/lib/ai/brief/schema";
import { auth } from "@/lib/auth";
import { MOODS } from "@/lib/daily/checkin";
import { getUserClock } from "@/lib/daily/clock";
import { dbDateToDay, localInstant } from "@/lib/daily/day";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("daily.history");
  return { title: t("title") };
}

const DAYS = 30;

/** Historique : un bloc par jour, avec le brief du matin et le check-in du soir. */
export default async function BriefsPage() {
  // Lecture en base à chaque requête : rien à pré-rendre (Cache Components).
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const [t, tMood, format, clock, briefs, checkins] = await Promise.all([
    getTranslations("daily.history"),
    getTranslations("daily.checkin.mood.options"),
    getFormatter(),
    getUserClock(userId),
    prisma.brief.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: DAYS,
      select: { date: true, content: true },
    }),
    prisma.checkin.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: DAYS,
      select: { date: true, mood: true, energy: true },
    }),
  ]);

  const days = new Map<
    string,
    { text: string | null; mood: string | null; energy: number | null }
  >();
  for (const brief of briefs) {
    const content = briefContentSchema.safeParse(brief.content);
    days.set(dbDateToDay(brief.date), {
      text: content.success ? content.data.text : null,
      mood: null,
      energy: null,
    });
  }
  for (const checkin of checkins) {
    const day = dbDateToDay(checkin.date);
    const entry = days.get(day) ?? { text: null, mood: null, energy: null };
    days.set(day, { ...entry, mood: checkin.mood, energy: checkin.energy });
  }
  const sorted = [...days.entries()].sort(([a], [b]) => b.localeCompare(a)).slice(0, DAYS);
  const moodLabel = (mood: string) =>
    z.enum(MOODS).safeParse(mood).success ? tMood(mood as (typeof MOODS)[number]) : mood;

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <Link
          href="/"
          aria-label={t("back")}
          className="group relative grid size-11 shrink-0 place-items-center rounded-full text-on-accent transition-[scale] duration-200 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-90 motion-reduce:transition-none"
        >
          <span
            aria-hidden
            className="absolute inset-0 animate-blob rounded-blob bg-accent inset-shadow-button transition-transform duration-300 group-hover:scale-110 motion-reduce:animate-none motion-reduce:transition-none"
          />
          <ArrowLeftIcon className="relative size-5" />
        </Link>
        <div className="flex min-w-0 flex-col">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted">{t("subtitle")}</p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="rounded-bubble bg-surface p-6 text-soft inset-shadow-glass">{t("empty")}</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {sorted.map(([day, entry], index) => (
            <li
              key={day}
              className={cn(
                "flex animate-rise flex-col gap-4 rounded-bubble bg-surface p-6 inset-shadow-glass [animation-fill-mode:backwards] motion-reduce:animate-none",
                ["", "[animation-delay:60ms]", "[animation-delay:120ms]"][Math.min(index, 2)],
              )}
            >
              <p className="text-sm font-medium text-muted first-letter:uppercase">
                {format.dateTime(localInstant(day, "12:00", clock.timeZone), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  timeZone: clock.timeZone,
                })}
              </p>
              <p className="leading-relaxed text-soft">{entry.text ?? t("noBrief")}</p>
              <WaveDivider />
              {entry.mood ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
                    {t("checkin")}
                  </span>
                  <span className="rounded-full bg-accent/12 px-3 py-1 font-medium text-accent">
                    {moodLabel(entry.mood)}
                  </span>
                  {entry.energy ? (
                    <span className="rounded-full bg-fg/6 px-3 py-1 text-soft tabular-nums">
                      {t("energy", { value: entry.energy })}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-muted">{t("noCheckin")}</p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon, HistoryIcon, PlaneIcon, StarIcon } from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { BLOCK_TONES, LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { getUserClock } from "@/lib/daily/clock";
import { cn } from "@/lib/utils";

import { daysUntil } from "../status";
import { getTrips, nextTrip, type TripView } from "../service";

/** Page Voyage (/travel) : le prochain voyage en grand, les idées, les voyages passés. */
export async function TravelPage({ userId }: { userId: string }) {
  const clock = await getUserClock(userId);
  const [t, format, trips] = await Promise.all([
    getTranslations("travel"),
    getFormatter(),
    getTrips(userId, clock.today),
  ]);
  const next = nextTrip(trips);
  const ideas = trips.filter(
    (trip) => trip.phase === "IDEA" || (trip.phase === "UPCOMING" && trip.id !== next?.id),
  );
  const past = trips.filter((trip) => trip.phase === "DONE").reverse();
  const range = (trip: TripView) =>
    trip.startDate
      ? t("dates", {
          start: format.dateTime(new Date(`${trip.startDate}T12:00:00`), {
            day: "numeric",
            month: "short",
          }),
          end: format.dateTime(new Date(`${trip.endDate ?? trip.startDate}T12:00:00`), {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
        })
      : (trip.period ?? "");

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <h1 className="sr-only">{t("title")}</h1>

      {next ? (
        <ToneBlock
          tone="trip"
          icon={PlaneIcon}
          title={t("page.next")}
          aside={
            <span className="rounded-full bg-module-trip/12 px-3 py-1 font-display text-sm font-semibold text-module-trip tabular-nums">
              {next.phase === "ONGOING"
                ? t("phase.ONGOING")
                : t("countdown", { count: daysUntil(next.startDate ?? clock.today, clock.today) })}
            </span>
          }
        >
          <Link
            href={`/travel/${next.id}`}
            className="group relative mt-3 mb-3 flex flex-col gap-5 rounded-3xl outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            <div className="flex flex-col gap-1 pr-8">
              <h3 className="font-display text-[2rem] leading-tight font-semibold tracking-tight">
                {next.title}
              </h3>
              <p className="text-soft">{range(next)}</p>
            </div>
            <div className="flex flex-col gap-2">
              <LiquidTube
                percent={next.preparation * 100}
                tone="trip"
                label={t("page.prep")}
                valueText={`${Math.round(next.preparation * 100)} %`}
              />
              <p className="text-sm text-muted">
                {t("page.prep")} · {Math.round(next.preparation * 100)} %
              </p>
            </div>
            <ArrowRightIcon className="absolute top-2 right-0 size-5 text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
          </Link>
        </ToneBlock>
      ) : trips.length === 0 ? (
        <section
          className={cn(
            "flex flex-col items-center gap-5 rounded-4xl border px-6 py-10 text-center",
            BLOCK_TONES.trip.border,
          )}
        >
          <FluidEntity size="lg" listening lively />
          <h2 className="font-display text-2xl font-semibold tracking-tight">{t("empty.title")}</h2>
          <p className="text-soft">{t("empty.body")}</p>
        </section>
      ) : null}

      <Link
        href="/travel/new"
        className="group flex h-16 items-center justify-between gap-3 rounded-full border border-accent/35 bg-accent/20 pr-6 pl-6 font-display text-lg font-semibold inset-shadow-glass backdrop-blur-xl transition-[scale] active:scale-[0.98]"
      >
        {t("page.find")}
        <ArrowRightIcon className="size-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </Link>

      {ideas.length > 0 || past.length > 0 ? (
        // Idées puis voyages passés : deux blocs reliés par un col liquide.
        <div className="flex flex-col">
          <LinkedBlocks>
            {(
              [
                { key: "ideas", list: ideas, icon: StarIcon },
                { key: "past", list: past, icon: HistoryIcon },
              ] as const
            ).map(({ key, list, icon }) =>
              list.length > 0 ? (
                <ToneBlock
                  key={key}
                  tone="trip"
                  icon={icon}
                  title={t(`page.${key}`)}
                  titleId={`travel-${key}`}
                  aside={
                    <span className="rounded-full bg-module-trip/12 px-2.5 py-0.5 text-xs font-semibold text-module-trip tabular-nums">
                      {list.length}
                    </span>
                  }
                >
                  <ul className="mt-1 flex flex-col divide-y divide-border">
                    {list.map((trip) => (
                      <li key={trip.id}>
                        <Link
                          href={`/travel/${trip.id}`}
                          aria-label={t("page.open", { name: trip.title })}
                          className="group flex items-center gap-4 py-3 outline-none focus-visible:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <span
                            aria-hidden
                            className={cn(
                              "size-3 shrink-0 rotate-45 rounded-drop",
                              trip.phase === "DONE"
                                ? "bg-module-trip"
                                : "border-2 border-module-trip",
                            )}
                          />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate font-display text-lg font-semibold tracking-tight">
                              {trip.title}
                            </span>
                            <span className="truncate text-sm text-muted">
                              {range(trip) || t(`phase.${trip.phase}`)}
                            </span>
                          </span>
                          <ArrowRightIcon className="size-4 text-muted transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </ToneBlock>
              ) : null,
            )}
          </LinkedBlocks>
        </div>
      ) : null}
    </div>
  );
}

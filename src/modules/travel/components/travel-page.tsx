import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { FluidEntity } from "@/components/ui/fluid-entity";
import { ArrowRightIcon } from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { PageBackdrop } from "@/components/ui/page-backdrop";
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
        <Link
          href={`/travel/${next.id}`}
          className="group relative isolate flex flex-col gap-5 overflow-hidden rounded-4xl bg-surface p-6 inset-shadow-glass outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span
            aria-hidden
            className="absolute -top-16 -right-16 -z-10 size-56 animate-blob rounded-blob bg-module-trip/14 motion-reduce:animate-none"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold tracking-[0.2em] text-module-trip uppercase">
              {t("page.next")}
            </p>
            <span className="rounded-full bg-module-trip/12 px-3 py-1 font-display text-sm font-semibold text-module-trip tabular-nums">
              {next.phase === "ONGOING"
                ? t("phase.ONGOING")
                : t("countdown", { count: daysUntil(next.startDate ?? clock.today, clock.today) })}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-[2rem] leading-tight font-semibold tracking-tight">
              {next.title}
            </h2>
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
          <ArrowRightIcon className="absolute top-6 right-6 size-5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
        </Link>
      ) : trips.length === 0 ? (
        <section className="flex flex-col items-center gap-5 rounded-4xl bg-surface px-6 py-10 text-center inset-shadow-glass">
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

      {[
        { key: "ideas", list: ideas },
        { key: "past", list: past },
      ].map(({ key, list }) =>
        list.length > 0 ? (
          <section key={key} aria-labelledby={`travel-${key}`} className="flex flex-col gap-3">
            <h2 id={`travel-${key}`} className="font-display text-xl font-semibold tracking-tight">
              {t(`page.${key as "ideas" | "past"}`)}
            </h2>
            <ul className="flex flex-col gap-3">
              {list.map((trip) => (
                <li key={trip.id}>
                  <Link
                    href={`/travel/${trip.id}`}
                    aria-label={t("page.open", { name: trip.title })}
                    className="group flex items-center gap-4 rounded-4xl bg-surface p-5 inset-shadow-glass outline-none focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-3 shrink-0 rotate-45 rounded-drop",
                        trip.phase === "DONE" ? "bg-module-trip" : "border-2 border-module-trip",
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
                    <ArrowRightIcon className="size-4 text-muted transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}

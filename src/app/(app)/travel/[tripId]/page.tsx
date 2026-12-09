import { connection } from "next/server";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import {
  BookIcon,
  CheckIcon,
  HistoryIcon,
  ListIcon,
  PlaneIcon,
  SparkIcon,
  StarIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { LiquidTube } from "@/components/ui/liquid-tube";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { getUserClock } from "@/lib/daily/clock";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { BackBlob } from "@/modules/budget/components/back-link";
import { formatMoney } from "@/modules/budget/money";
import { getMainCurrency } from "@/modules/budget/service";
import {
  BookingForm,
  CheckList,
  DeleteBooking,
  FreeTime,
  ItineraryControls,
  JournalControls,
  LinkSavings,
  PreparationButton,
  TripSettings,
  TripTabs,
} from "@/modules/travel/components/travel-controls";
import { daysUntil, dayDate, itineraryDayIndex } from "@/modules/travel/status";
import { getTrip } from "@/modules/travel/service";

const TABS = ["itinerary", "prep", "bookings", "budget", "journal"] as const;
/** Contenu d'un bloc (sous l'en-tête goutte + titre + bulle). */
const BODY = "mt-3 flex flex-col gap-4 pb-3";

/** Page d'un voyage, en onglets : itinéraire, préparation, réservations, budget, carnet. */
export default async function TripPage({
  params,
  searchParams,
}: {
  params: Promise<{ tripId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [{ tripId }, { tab: rawTab }] = await Promise.all([params, searchParams]);
  const clock = await getUserClock(userId);
  const [t, tDump, format, locale, currency, trip] = await Promise.all([
    getTranslations("travel"),
    getTranslations("dump.bookingKinds"),
    getFormatter(),
    getLocale(),
    getMainCurrency(userId),
    getTrip(userId, tripId, clock.today),
  ]);
  if (!trip) notFound();
  const tab = TABS.find((x) => x === rawTab) ?? (trip.phase === "DONE" ? "journal" : "itinerary");
  const money = (minor: number) => formatMoney(minor, currency, locale);
  const date = (day: string) =>
    format.dateTime(new Date(`${day}T12:00:00`), {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  const todayIndex = trip.startDate
    ? itineraryDayIndex(trip.startDate, trip.endDate, clock.today)
    : null;
  const book = trip.bookId
    ? await prisma.book.findUnique({
        where: { id: trip.bookId },
        select: { id: true, title: true, authors: true },
      })
    : null;

  return (
    <div className="flex flex-col gap-6">
      <PageBackdrop />
      <div className="flex items-center justify-between gap-3">
        <BackBlob href="/travel" label={t("trip.back")} />
        <span className="rounded-full bg-module-trip/12 px-3 py-1 text-sm font-semibold text-module-trip">
          {trip.phase === "UPCOMING" && trip.startDate
            ? t("countdown", { count: daysUntil(trip.startDate, clock.today) })
            : t(`phase.${trip.phase}`)}
        </span>
      </div>
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[2rem] leading-[1.05] font-semibold tracking-tight">
          {trip.title}
        </h1>
        <p className="text-soft">
          {trip.startDate
            ? t("dates", { start: date(trip.startDate), end: date(trip.endDate ?? trip.startDate) })
            : (trip.period ?? t("trip.noDates"))}
        </p>
        {trip.notes ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">{trip.notes}</p>
        ) : null}
      </header>

      <TripSettings
        tripId={trip.id}
        startDate={trip.startDate}
        endDate={trip.endDate}
        budget={trip.budgetMinor ? trip.budgetMinor / 100 : null}
      />
      <TripTabs tripId={trip.id} tab={tab} />

      {tab === "itinerary" ? (
        <div className="flex flex-col gap-4">
          {trip.itinerary.length === 0 ? (
            <>
              {trip.phase === "ONGOING" ? <FreeTime tripId={trip.id} /> : null}
              <p className="text-sm text-muted">{t("itinerary.empty")}</p>
              <ItineraryControls tripId={trip.id} hasItinerary={false} />
            </>
          ) : (
            // Temps libre, jours du voyage, ajustement : des blocs reliés par un col liquide.
            <div className="flex flex-col">
              <LinkedBlocks>
                {trip.phase === "ONGOING" ? <FreeTime tripId={trip.id} /> : null}
                <ToneBlock tone="trip" icon={PlaneIcon} title={t("trip.tabs.itinerary")}>
                  <ol className="mt-1 flex flex-col divide-y divide-border">
                    {trip.itinerary.map((day) => {
                      const today = day.day === todayIndex;
                      return (
                        <li
                          key={day.day}
                          aria-current={today ? "date" : undefined}
                          className="flex flex-col gap-3 py-4"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <h3
                              className={cn(
                                "flex items-center gap-2 font-display text-lg font-semibold tracking-tight",
                                today && "text-module-trip",
                              )}
                            >
                              <span
                                aria-hidden
                                className={cn(
                                  "size-2.5 shrink-0 rotate-45 rounded-drop",
                                  today ? "bg-module-trip" : "border-2 border-module-trip/50",
                                )}
                              />
                              {t("itinerary.day", { day: day.day })} · {day.title}
                            </h3>
                            {trip.startDate ? (
                              <span className="shrink-0 text-xs text-muted">
                                {date(dayDate(trip.startDate, day.day))}
                              </span>
                            ) : null}
                          </div>
                          {day.off ? (
                            <p className="text-sm text-module-trip">{t("itinerary.off")}</p>
                          ) : null}
                          <ul className="flex flex-col gap-2.5">
                            {day.activities.map((a, i) => (
                              <li key={i} className="flex gap-3">
                                <span className="w-12 shrink-0 font-display text-sm text-muted tabular-nums">
                                  {a.time ?? "—"}
                                </span>
                                <span className="flex flex-col">
                                  <span className="font-medium">{a.title}</span>
                                  <span className="text-sm text-muted">{a.description}</span>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      );
                    })}
                  </ol>
                </ToneBlock>
                <ItineraryControls tripId={trip.id} hasItinerary />
              </LinkedBlocks>
            </div>
          )}
        </div>
      ) : null}

      {tab === "prep" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col">
            <LinkedBlocks>
              <ToneBlock tone="trip" icon={CheckIcon} title={t("prep.gauge")}>
                <div className={BODY}>
                  <LiquidTube
                    percent={trip.preparation * 100}
                    tone="trip"
                    label={t("prep.gauge")}
                    valueText={`${Math.round(trip.preparation * 100)} %`}
                  />
                </div>
              </ToneBlock>
              {trip.papers.length > 0 ? (
                <ToneBlock tone="trip" icon={ListIcon} title={t("prep.papers")}>
                  <div className={BODY}>
                    <p className="rounded-2xl bg-module-trip/10 px-4 py-3 text-sm text-soft">
                      {t("prep.papersHint")}
                    </p>
                    <CheckList tripId={trip.id} list="papers" items={trip.papers} />
                  </div>
                </ToneBlock>
              ) : null}
              {trip.packing.length > 0 ? (
                <ToneBlock tone="trip" icon={PlaneIcon} title={t("prep.packing")}>
                  <div className={BODY}>
                    <CheckList tripId={trip.id} list="packing" items={trip.packing} grouped />
                  </div>
                </ToneBlock>
              ) : null}
              {book ? (
                <ToneBlock tone="read" icon={BookIcon} title={t("prep.book")}>
                  <div className="mt-3 flex flex-col gap-1 pb-3">
                    <p className="font-display text-lg font-semibold">{book.title}</p>
                    {book.authors[0] ? (
                      <p className="text-sm text-muted">{book.authors[0]}</p>
                    ) : null}
                    <Link
                      href={`/reading/${book.id}`}
                      className="mt-2 self-start rounded-sm text-sm font-medium text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {t("prep.bookLink")}
                    </Link>
                  </div>
                </ToneBlock>
              ) : null}
            </LinkedBlocks>
          </div>
          {trip.packing.length === 0 ? (
            <PreparationButton tripId={trip.id} label={t("prep.generate")} />
          ) : null}
        </div>
      ) : null}

      {tab === "bookings" ? (
        <div className="flex flex-col">
          <LinkedBlocks>
            <ToneBlock
              tone="trip"
              icon={PlaneIcon}
              title={t("trip.tabs.bookings")}
              aside={
                trip.bookings.length > 0 ? (
                  <span className="rounded-full bg-module-trip/12 px-2.5 py-0.5 text-xs font-semibold text-module-trip tabular-nums">
                    {trip.bookings.length}
                  </span>
                ) : null
              }
            >
              {trip.bookings.length === 0 ? (
                <p className="mt-2 pb-3 text-sm text-muted">{t("bookings.empty")}</p>
              ) : (
                <ul className="mt-1 flex flex-col divide-y divide-border">
                  {trip.bookings.map((b) => (
                    <li key={b.id} className="flex items-center gap-4 py-3">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-xs font-semibold tracking-[0.2em] text-module-trip uppercase">
                          {tDump(b.kind as "FLIGHT")}
                        </span>
                        <span className="truncate font-medium">{b.title}</span>
                        <span className="text-xs text-muted">
                          {[b.date ? date(b.date) : null, b.time, b.reference]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                      <DeleteBooking tripId={trip.id} bookingId={b.id} title={b.title} />
                    </li>
                  ))}
                </ul>
              )}
            </ToneBlock>
            <BookingForm tripId={trip.id} />
          </LinkedBlocks>
        </div>
      ) : null}

      {tab === "budget" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col">
            <LinkedBlocks>
              {trip.estimateMinor ? (
                <ToneBlock tone="trip" icon={SparkIcon} title={t("budget.estimate")}>
                  <div className="mt-2 flex flex-col gap-1 pb-3">
                    <p className="font-display text-3xl font-semibold tabular-nums">
                      {money(trip.estimateMinor)}
                    </p>
                    <p className="text-xs text-muted">{t("budget.estimateHint")}</p>
                  </div>
                </ToneBlock>
              ) : null}
              <ToneBlock tone="trip" icon={WalletIcon} title={t("budget.spent")}>
                <div className={BODY}>
                  <p className="font-display text-4xl font-semibold tabular-nums">
                    {money(trip.spentMinor)}
                  </p>
                  {trip.budgetMinor ? (
                    <>
                      <LiquidTube
                        percent={Math.min(100, (trip.spentMinor / trip.budgetMinor) * 100)}
                        tone="trip"
                        label={t("budget.envelope")}
                      />
                      <p
                        className={cn(
                          "text-sm",
                          trip.spentMinor > trip.budgetMinor ? "text-danger" : "text-soft",
                        )}
                      >
                        {trip.spentMinor > trip.budgetMinor
                          ? t("budget.over", { amount: money(trip.spentMinor - trip.budgetMinor) })
                          : t("budget.left", { amount: money(trip.budgetMinor - trip.spentMinor) })}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-muted">{t("budget.none")}</p>
                  )}
                </div>
              </ToneBlock>
            </LinkedBlocks>
          </div>
          {trip.savingsGoalId ? (
            <Link
              href="/budget"
              className="self-start rounded-sm text-sm font-medium text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {t("budget.linked")} · {t("budget.goal")}
            </Link>
          ) : trip.budgetMinor || trip.estimateMinor ? (
            <div className="self-start">
              <LinkSavings tripId={trip.id} />
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "journal" ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col">
            <LinkedBlocks>
              {trip.journal ? (
                <ToneBlock tone="trip" icon={HistoryIcon} title={t("journal.title")}>
                  <p className="mt-3 pb-3 leading-relaxed whitespace-pre-line text-soft">
                    {trip.journal}
                  </p>
                </ToneBlock>
              ) : null}
              <ToneBlock
                tone="trip"
                icon={StarIcon}
                title={t("journal.moments")}
                aside={
                  trip.moments.length > 0 ? (
                    <span className="rounded-full bg-module-trip/12 px-2.5 py-0.5 text-xs font-semibold text-module-trip tabular-nums">
                      {trip.moments.length}
                    </span>
                  ) : null
                }
              >
                {trip.moments.length === 0 ? (
                  <p className="mt-2 pb-3 text-sm text-muted">{t("journal.noMoments")}</p>
                ) : (
                  <ul className="mt-1 flex flex-col divide-y divide-border">
                    {trip.moments.map((m) => (
                      <li key={m.id} className="flex gap-3 py-3">
                        <span
                          aria-hidden
                          className="mt-2 size-2.5 shrink-0 rotate-45 rounded-drop bg-module-trip"
                        />
                        <span>
                          <span className="text-xs text-muted">{date(m.date)}</span>
                          <span className="block">{m.text}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </ToneBlock>
            </LinkedBlocks>
          </div>
          <JournalControls
            tripId={trip.id}
            liked={trip.liked}
            startDate={trip.startDate}
            endDate={trip.endDate}
            budget={trip.budgetMinor ? trip.budgetMinor / 100 : null}
          />
        </div>
      ) : null}
    </div>
  );
}

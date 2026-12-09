import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Fragment, Suspense } from "react";

import { AccentPicker } from "@/components/progress/accent-picker";
import { BadgeDrop } from "@/components/progress/badge-drop";
import { QuestCard } from "@/components/progress/quest-card";
import { levelTitle } from "@/components/progress/quest-text";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { OutlineNeckX } from "@/components/daily/liquid-neck";
import {
  BoltIcon,
  HistoryIcon,
  LeafIcon,
  ListIcon,
  SparkIcon,
  StarIcon,
  UserIcon,
} from "@/components/ui/icons";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { dbDateToDay, localInstant } from "@/lib/daily/day";
import { BADGES } from "@/lib/progress/badges";
import {
  entityTier,
  levelInfo,
  nextTier,
  tierFor,
  TITLE_TIERS,
  type TitleTier,
} from "@/lib/progress/level";
import { streakMultiplier } from "@/lib/progress/rules";
import { ensureTitles, ensureWeekQuests, recentXp, syncProgress } from "@/lib/progress/service";
import { ACCENTS } from "@/lib/progress/themes";
import { JOKERS_PER_MONTH } from "@/modules/routines/types";
import { cn } from "@/lib/utils";

export default async function ProgressPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  return (
    <div className="flex flex-col">
      <PageBackdrop />
      <Suspense fallback={<ProgressSkeleton />}>
        <ProgressContent userId={userId} />
      </Suspense>
    </div>
  );
}

async function ProgressContent({ userId }: { userId: string }) {
  const [t, format, sync, quests, titles, history] = await Promise.all([
    getTranslations("progress"),
    getFormatter(),
    syncProgress(userId),
    ensureWeekQuests(userId),
    ensureTitles(userId),
    recentXp(userId),
  ]);
  const { clock, streak } = sync;
  const info = levelInfo(sync.xp, sync.level);
  const titleOf = (tier: TitleTier) =>
    levelTitle(t, titles.find((title) => title.level === tier)?.title ?? null, tier);
  const currentTier = tierFor(info.level);
  const upcoming = nextTier(info.level);
  const multiplier = streakMultiplier(streak.current);
  const nextStep = streak.current < 7 ? 7 : streak.current < 30 ? 30 : null;
  const earnedCount = sync.badges.filter((badge) => badge.earned).length;
  const questsDone = quests.filter((quest) => quest.state.done).length;

  // Historique groupé par jour (le plus récent d'abord).
  const days = new Map<string, typeof history>();
  for (const event of history) {
    const day = dbDateToDay(event.day);
    days.set(day, [...(days.get(day) ?? []), event]);
  }
  const shortDay = (day: string) =>
    format.dateTime(localInstant(day, "12:00", clock.timeZone), {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: clock.timeZone,
    });

  return (
    <div className="flex flex-col gap-10">
      {/* Le niveau et le titre en grand, la jauge liquide. */}
      <header className="flex flex-col items-center gap-4 pt-2 text-center">
        <div className="relative grid place-items-center">
          <span
            aria-hidden
            className="absolute size-52 animate-blob rounded-blob bg-accent/8 motion-reduce:animate-none"
          />
          <FluidEntity size="lg" tier={entityTier(info.level)} lively>
            {/* L'éclair de l'XP, embossé : une ombre en creux, puis le trait nacré. */}
            <BoltIcon className="col-start-1 row-start-1 size-14 translate-x-px translate-y-0.5 text-black/25" />
            <BoltIcon className="col-start-1 row-start-1 size-14 text-white/90" />
          </FluidEntity>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            {t("level", { level: info.level })}
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">
            {titleOf(currentTier)}
          </h1>
        </div>
        <div className="flex w-full max-w-sm flex-col gap-2">
          <LiquidProgress
            value={Math.round(info.ratio * 100)}
            label={t("gaugeLabel", { level: info.level + 1 })}
            valueText={`${info.current} / ${info.span} XP`}
          />
          <div className="flex justify-between text-xs text-muted tabular-nums">
            <span>{t("xpTotal", { xp: format.number(sync.xp) })}</span>
            <span>
              {info.max ? t("maxLevel") : t("xpLeft", { xp: info.left, level: info.level + 1 })}
            </span>
          </div>
        </div>
        {/* En un coup d'œil : série, badges, quêtes — trois blocs au trait, liés par un col. */}
        <div className="mt-2 flex w-full max-w-sm items-center">
          {[
            { label: t("stats.streak"), value: t("stats.streakValue", { count: streak.current }) },
            { label: t("stats.badges"), value: `${earnedCount}/${BADGES.length}` },
            { label: t("stats.quests"), value: `${questsDone}/${quests.length}` },
          ].map((stat, index) => (
            <Fragment key={stat.label}>
              {index > 0 ? <OutlineNeckX /> : null}
              <dl className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-3xl border border-accent/25 px-2 py-3">
                <dt className="text-[0.6875rem] text-muted">{stat.label}</dt>
                <dd className="font-display text-base font-semibold tabular-nums">{stat.value}</dd>
              </dl>
            </Fragment>
          ))}
        </div>
      </header>

      <div className="flex flex-col">
        <LinkedBlocks>
          {/* Série globale et jokers. */}
          <ToneBlock
            tone="entity"
            icon={SparkIcon}
            title={t("streak.title")}
            titleId="streak"
            aside={
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold tabular-nums",
                  multiplier > 1 ? "bg-accent text-on-accent" : "bg-accent/12 text-accent",
                )}
              >
                {t("streak.multiplier", { value: format.number(multiplier) })}
              </span>
            }
            className="pb-5"
          >
            <div className="flex flex-col gap-4 pt-3">
              <div className="flex flex-col gap-1">
                <p className="font-display text-3xl font-semibold tracking-tight tabular-nums">
                  {t("streak.days", { count: streak.current })}
                </p>
                <p className="text-sm text-soft">
                  {streak.todayActive ? t("streak.todayDone") : t("streak.todayPending")}
                </p>
              </div>
              {nextStep ? (
                <div className="flex flex-col gap-2">
                  <LiquidProgress
                    value={streak.current}
                    max={nextStep}
                    size="sm"
                    label={t("streak.nextMultiplier", {
                      value: format.number(streakMultiplier(nextStep)),
                      count: nextStep - streak.current,
                    })}
                  />
                  <span className="text-xs text-muted">
                    {t("streak.nextMultiplier", {
                      value: format.number(streakMultiplier(nextStep)),
                      count: nextStep - streak.current,
                    })}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4 border-t border-fg/8 pt-4">
                <div className="flex items-center gap-2">
                  {Array.from({ length: JOKERS_PER_MONTH }, (_, i) => (
                    <span
                      key={i}
                      aria-hidden
                      className={cn(
                        "size-3.5 rotate-45 rounded-drop",
                        i < streak.jokersLeft ? "bg-accent" : "border-2 border-fg/15",
                      )}
                    />
                  ))}
                  <span className="text-sm text-soft">
                    {t("streak.jokers", { count: streak.jokersLeft })}
                  </span>
                </div>
                <span className="text-xs text-muted">
                  {t("streak.best", { count: streak.best })}
                </span>
              </div>
            </div>
          </ToneBlock>

          {/* Quêtes de la semaine. */}
          <ToneBlock
            tone="entity"
            icon={ListIcon}
            title={t("quests.title")}
            titleId="quests"
            aside={
              quests.length > 0 ? (
                <span className="text-sm text-muted tabular-nums">
                  {questsDone}/{quests.length}
                </span>
              ) : null
            }
            className="pb-5"
          >
            {quests.length === 0 ? (
              <p className="pt-3 text-sm text-muted">{t("quests.empty")}</p>
            ) : (
              <div className="flex flex-col gap-3 pt-3">
                {quests.map((quest) => (
                  <QuestCard key={quest.id} quest={quest} />
                ))}
              </div>
            )}
          </ToneBlock>

          {/* Badges : obtenus en couleur, à débloquer en grisé ; la rangée défile. */}
          <ToneBlock
            tone="entity"
            icon={StarIcon}
            title={t("badges.title")}
            titleId="badges"
            aside={
              <span className="text-sm text-muted tabular-nums">
                {t("badges.count", { count: earnedCount, total: BADGES.length })}
              </span>
            }
            className="pb-4"
          >
            <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pt-3 pb-1 [&::-webkit-scrollbar]:hidden">
              {[...sync.badges]
                .sort((a, b) => Number(b.earned) - Number(a.earned))
                .map((badge) => {
                  const def = BADGES.find((item) => item.key === badge.key)!;
                  return (
                    <li key={badge.key} className="w-20 shrink-0 snap-start">
                      <Link
                        href={`/progress/badges/${badge.key}`}
                        className="flex flex-col items-center gap-1.5 rounded-3xl text-center outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <BadgeDrop
                          icon={def.icon}
                          tone={def.tone}
                          earned={badge.earned}
                          ratio={badge.value / badge.target}
                        />
                        <span
                          className={cn(
                            "line-clamp-2 text-[0.6875rem] leading-tight font-medium",
                            badge.earned ? "text-fg" : "text-muted",
                          )}
                        >
                          {t(`badges.items.${badge.key}.name`)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </ToneBlock>

          {/* Titres : ceux obtenus, l'actuel, le prochain. */}
          <ToneBlock
            tone="entity"
            icon={UserIcon}
            title={t("titles.title")}
            titleId="titles"
            className="pb-3"
          >
            <ol className="-mx-2 flex flex-col gap-1 pt-2">
              {TITLE_TIERS.filter((tier) => tier <= info.level || tier === upcoming).map((tier) => {
                const current = tier === currentTier;
                const next = tier === upcoming;
                return (
                  <li
                    key={tier}
                    className={cn(
                      "flex items-center gap-3 rounded-3xl px-3 py-2.5",
                      current && "bg-accent/10",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "size-3 shrink-0 rotate-45 rounded-drop",
                        next ? "border-2 border-fg/15" : "bg-accent",
                      )}
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate font-medium",
                        next ? "text-muted" : "text-fg",
                        current && "font-display font-semibold",
                      )}
                    >
                      {titleOf(tier)}
                    </span>
                    <span className="shrink-0 text-xs text-muted">
                      {current ? t("titles.current") : next ? t("titles.next") : null}
                      {current || next ? " · " : null}
                      {t("titles.atLevel", { level: tier })}
                    </span>
                  </li>
                );
              })}
            </ol>
          </ToneBlock>

          {/* Récompenses : thèmes débloqués par niveau. */}
          <ToneBlock
            tone="entity"
            icon={LeafIcon}
            title={t("rewards.title")}
            titleId="themes"
            className="pb-4"
          >
            <div className="pt-3">
              <AccentPicker
                current={sync.accent}
                options={ACCENTS.map((accent) => ({
                  key: accent.key,
                  level: accent.level,
                  unlocked: accent.level <= info.level,
                }))}
              />
            </div>
          </ToneBlock>

          {/* Historique : d'où vient chaque gain, un jour par goutte au trait. */}
          <ToneBlock
            tone="entity"
            icon={HistoryIcon}
            title={t("history.title")}
            titleId="history"
            className="pb-4"
          >
            {history.length === 0 ? (
              <p className="pt-3 pb-1 text-sm text-muted">{t("history.empty")}</p>
            ) : (
              <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 [scrollbar-width:none] overflow-x-auto px-5 pt-3 pb-1 [&::-webkit-scrollbar]:hidden">
                {[...days].map(([day, events], index) => {
                  const kept = events.filter((event) => !event.revokedAt);
                  const total = kept.reduce((sum, event) => sum + event.amount, 0);
                  const shown = events.slice(0, 3);
                  return (
                    <Fragment key={day}>
                      {index > 0 ? (
                        <li aria-hidden className="flex shrink-0 items-center">
                          <OutlineNeckX className="h-14 w-5" />
                        </li>
                      ) : null}
                      <li className="flex w-40 shrink-0 snap-start flex-col gap-2.5 rounded-3xl border border-fg/10 p-4">
                        <div className="flex flex-col">
                          <span className="text-[0.6875rem] text-muted first-letter:uppercase">
                            {shortDay(day)}
                          </span>
                          <span className="font-display text-xl font-semibold text-accent tabular-nums">
                            {t("feedback.gain", { xp: total })}
                          </span>
                        </div>
                        <ul className="flex flex-col gap-1">
                          {shown.map((event) => (
                            <li
                              key={event.id}
                              className={cn(
                                "flex items-baseline gap-1.5 text-[0.6875rem]",
                                event.revokedAt ? "text-muted line-through" : "text-soft",
                              )}
                            >
                              <span className="min-w-0 flex-1 truncate">
                                {t(`history.sources.${event.source}`)}
                              </span>
                              <span className="shrink-0 tabular-nums">+{event.amount}</span>
                            </li>
                          ))}
                          {events.length > shown.length ? (
                            <li className="text-[0.6875rem] text-muted">
                              {t("history.more", { count: events.length - shown.length })}
                            </li>
                          ) : null}
                        </ul>
                      </li>
                    </Fragment>
                  );
                })}
              </ul>
            )}
          </ToneBlock>
        </LinkedBlocks>
      </div>
    </div>
  );
}

function ProgressSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-12">
      <div className="flex flex-col items-center gap-4 pt-2">
        <span className="size-32 animate-pulse rounded-blob bg-fg/6" />
        <span className="h-8 w-48 animate-pulse rounded-full bg-fg/6" />
        <span className="h-4 w-full max-w-sm animate-pulse rounded-full bg-fg/6" />
      </div>
      <span className="h-40 animate-pulse rounded-4xl border border-accent/20" />
      <span className="h-56 animate-pulse rounded-4xl border border-accent/20" />
    </div>
  );
}

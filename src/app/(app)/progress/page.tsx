import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense, type ReactNode } from "react";

import { AccentPicker } from "@/components/progress/accent-picker";
import { BadgeDrop } from "@/components/progress/badge-drop";
import { QuestCard } from "@/components/progress/quest-card";
import { levelTitle } from "@/components/progress/quest-text";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { SectionHeader } from "@/components/ui/section-header";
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
import { streakMultiplier, XP_RULES, XP_SOURCES } from "@/lib/progress/rules";
import { ensureTitles, ensureWeekQuests, recentXp, syncProgress } from "@/lib/progress/service";
import { ACCENTS } from "@/lib/progress/themes";
import { JOKERS_PER_MONTH } from "@/modules/routines/types";
import { cn } from "@/lib/utils";

const CARD = "rounded-4xl bg-surface/70 p-6 inset-shadow-glass";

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

  // Historique groupé par jour (le plus récent d'abord).
  const days = new Map<string, typeof history>();
  for (const event of history) {
    const day = dbDateToDay(event.day);
    days.set(day, [...(days.get(day) ?? []), event]);
  }
  const dayLabel = (day: string) =>
    format.dateTime(localInstant(day, "12:00", clock.timeZone), {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: clock.timeZone,
    });

  return (
    <div className="flex flex-col gap-12">
      {/* Le niveau et le titre en grand, la jauge liquide. */}
      <header className="flex flex-col items-center gap-4 pt-2 text-center">
        <FluidEntity size="lg" tier={entityTier(info.level)} lively />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-muted">{t("level", { level: info.level })}</p>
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
      </header>

      {/* Série globale et jokers. */}
      <section aria-labelledby="streak" className={cn(CARD, "flex flex-col gap-5")}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="streak" className="text-sm font-medium text-muted">
              {t("streak.title")}
            </h2>
            <p className="font-display text-3xl font-semibold tracking-tight tabular-nums">
              {t("streak.days", { count: streak.current })}
            </p>
            <p className="text-sm text-soft">
              {streak.todayActive ? t("streak.todayDone") : t("streak.todayPending")}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold tabular-nums",
                multiplier > 1 ? "bg-accent text-on-accent" : "bg-accent/12 text-accent",
              )}
            >
              {t("streak.multiplier", { value: format.number(multiplier) })}
            </span>
            {nextStep ? (
              <span className="text-xs text-muted">
                {t("streak.nextMultiplier", {
                  value: format.number(streakMultiplier(nextStep)),
                  count: nextStep - streak.current,
                })}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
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
          <span className="text-xs text-muted">{t("streak.best", { count: streak.best })}</span>
        </div>
        <p className="text-xs text-muted">{t("streak.explain")}</p>
      </section>

      {/* Quêtes de la semaine. */}
      <section aria-labelledby="quests" className="flex flex-col gap-4">
        <SectionHeader id="quests" title={t("quests.title")} />
        {quests.length === 0 ? (
          <p className="text-sm text-muted">{t("quests.empty")}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {quests.map((quest) => (
              <QuestCard key={quest.id} quest={quest} />
            ))}
          </div>
        )}
      </section>

      {/* Badges : obtenus en couleur, à débloquer en grisé. */}
      <section aria-labelledby="badges" className="flex flex-col gap-4">
        <SectionHeader
          id="badges"
          title={t("badges.title")}
          action={
            <span className="text-sm text-muted tabular-nums">
              {t("badges.count", { count: earnedCount, total: BADGES.length })}
            </span>
          }
        />
        <ul className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6">
          {sync.badges.map((badge) => {
            const def = BADGES.find((item) => item.key === badge.key)!;
            return (
              <li key={badge.key}>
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
      </section>

      {/* Titres : ceux obtenus, l'actuel, le prochain. */}
      <section aria-labelledby="titles" className="flex flex-col gap-4">
        <SectionHeader id="titles" title={t("titles.title")} />
        <ol className={cn(CARD, "flex flex-col gap-1 p-3")}>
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
      </section>

      {/* Récompenses : thèmes débloqués par niveau. */}
      <section aria-labelledby="themes" className="flex flex-col gap-4">
        <SectionHeader id="themes" title={t("rewards.title")} />
        <p className="-mt-2 text-sm text-soft">{t("rewards.hint")}</p>
        <AccentPicker
          current={sync.accent}
          options={ACCENTS.map((accent) => ({
            key: accent.key,
            level: accent.level,
            unlocked: accent.level <= info.level,
          }))}
        />
        <p className="text-xs text-muted">{t("rewards.entity")}</p>
      </section>

      {/* Historique : d'où vient chaque gain. */}
      <section aria-labelledby="history" className="flex flex-col gap-4">
        <SectionHeader id="history" title={t("history.title")} />
        {history.length === 0 ? (
          <p className="text-sm text-muted">{t("history.empty")}</p>
        ) : (
          <div className="flex flex-col gap-5">
            {[...days].map(([day, events]) => (
              <div key={day} className="flex flex-col gap-1">
                <h3 className="px-1 text-xs font-medium text-muted first-letter:uppercase">
                  {dayLabel(day)}
                </h3>
                <ul className={cn(CARD, "flex flex-col divide-y divide-border p-0 px-5")}>
                  {events.map((event) => (
                    <li key={event.id} className="flex items-center gap-3 py-3">
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span
                          className={cn(
                            "truncate text-sm font-medium",
                            event.revokedAt && "text-muted line-through",
                          )}
                        >
                          {t(`history.sources.${event.source}`)}
                        </span>
                        {event.label ? (
                          <span className="truncate text-xs text-muted">{event.label}</span>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {event.revokedAt ? (
                          <Tag>{t("history.revoked")}</Tag>
                        ) : event.backfill ? (
                          <Tag>{t("history.backfill")}</Tag>
                        ) : null}
                        {event.bonus > 0 && !event.revokedAt ? (
                          <Tag>{t("history.bonus")}</Tag>
                        ) : null}
                        {event.multiplier > 1 && !event.revokedAt ? (
                          <Tag>{`x${format.number(event.multiplier)}`}</Tag>
                        ) : null}
                        <span
                          className={cn(
                            "w-14 text-right font-display text-sm font-semibold tabular-nums",
                            event.revokedAt ? "text-muted line-through" : "text-accent",
                          )}
                        >
                          {t("feedback.gain", { xp: event.amount })}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Barème : transparent, ajustable dans src/lib/progress/rules.ts. */}
      <section aria-labelledby="rules" className="flex flex-col gap-4">
        <SectionHeader id="rules" title={t("rules.title")} />
        <div className={cn(CARD, "flex flex-col gap-4")}>
          <ul className="flex flex-col gap-2">
            {XP_SOURCES.filter((source) => source !== "QUEST").map((source) => (
              <li key={source} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="flex min-w-0 flex-col">
                  <span className="text-soft">{t(`history.sources.${source}`)}</span>
                  {XP_RULES[source].dailyCap < 3 && XP_RULES[source].action ? (
                    <span className="text-xs text-muted">
                      {t("rules.perDay", { count: XP_RULES[source].dailyCap })}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 font-medium text-accent tabular-nums">
                  {t("feedback.gain", { xp: XP_RULES[source].xp })}
                </span>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-1.5 border-t border-border pt-4 text-xs text-muted">
            <li>{t("rules.streakBonus")}</li>
            <li>{t("rules.alignedBonus")}</li>
            <li>{t("rules.never")}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-fg/6 px-2 py-0.5 text-[0.6875rem] font-medium text-muted">
      {children}
    </span>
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
      <span className="h-40 animate-pulse rounded-4xl bg-fg/6" />
      <span className="h-56 animate-pulse rounded-4xl bg-fg/6" />
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";
import { Suspense, type CSSProperties } from "react";

import { BadgeDrop } from "@/components/progress/badge-drop";
import { QuestCard } from "@/components/progress/quest-card";
import { levelTitle } from "@/components/progress/quest-text";
import { FluidEntity } from "@/components/ui/fluid-entity";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { BoltIcon, HistoryIcon, ListIcon, SparkIcon, StarIcon } from "@/components/ui/icons";
import { ShowMoreList } from "@/components/ui/show-more-list";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { BUBBLE_BODY } from "@/components/home/module-icon-3d";
import { auth } from "@/lib/auth";
import { dbDateToDay, localInstant, shiftDay } from "@/lib/daily/day";
import { BADGES } from "@/lib/progress/badges";
import { entityTier, levelInfo, tierFor, type TitleTier } from "@/lib/progress/level";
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
    recentXp(userId, 200),
  ]);
  const { clock, streak } = sync;
  const info = levelInfo(sync.xp, sync.level);
  const titleOf = (tier: TitleTier) =>
    levelTitle(t, titles.find((title) => title.level === tier)?.title ?? null, tier);
  const currentTier = tierFor(info.level);
  const multiplier = streakMultiplier(streak.current);
  const earnedCount = sync.badges.filter((badge) => badge.earned).length;
  const questsDone = quests.filter((quest) => quest.state.done).length;

  // XP des 7 derniers jours (aujourd'hui à droite), gains annulés exclus.
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(clock.today, i - 6)).map((day) => ({
    day,
    xp: history
      .filter((event) => !event.revokedAt && dbDateToDay(event.day) === day)
      .reduce((sum, event) => sum + event.amount, 0),
  }));
  const weekTotal = week.reduce((sum, entry) => sum + entry.xp, 0);
  const weekMax = Math.max(1, ...week.map((entry) => entry.xp));
  const narrowDay = (day: string) =>
    format.dateTime(localInstant(day, "12:00", clock.timeZone), {
      weekday: "narrow",
      timeZone: clock.timeZone,
    });
  // Badges : obtenus d'abord, puis les plus avancés.
  const badgesSorted = [...sync.badges].sort(
    (a, b) => Number(b.earned) - Number(a.earned) || b.value / b.target - a.value / a.target,
  );
  // Le prochain thème à débloquer (rappelé sous la jauge).
  const nextAccent = ACCENTS.filter((accent) => accent.level > info.level).sort(
    (a, b) => a.level - b.level,
  )[0];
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
      <header className="flex flex-col items-center gap-3 text-center">
        <div className="relative grid place-items-center">
          <span
            aria-hidden
            className="absolute size-32 animate-blob rounded-blob bg-accent/8 motion-reduce:animate-none"
          />
          <FluidEntity size="md" tier={entityTier(info.level)} lively className="size-20">
            {/* L'éclair de l'XP, embossé : une ombre en creux, puis le trait nacré. */}
            <BoltIcon className="col-start-1 row-start-1 size-9 translate-x-px translate-y-0.5 text-black/25" />
            <BoltIcon className="col-start-1 row-start-1 size-9 text-white/90" />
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
          <p className="text-xs text-muted tabular-nums">
            {info.max ? t("maxLevel") : t("xpLeft", { xp: info.left, level: info.level + 1 })}
            {nextAccent ? ` · ${t("rewards.nextTheme", { level: nextAccent.level })}` : ""}
          </p>
        </div>
      </header>

      <div className="flex flex-col">
        <LinkedBlocks>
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
              <div className="flex flex-col gap-1 pt-2">
                {quests.map((quest) => (
                  <QuestCard key={quest.id} quest={quest} />
                ))}
              </div>
            )}
          </ToneBlock>

          {/* Série globale et jokers. */}
          <ToneBlock
            tone="entity"
            icon={SparkIcon}
            title={t("streak.title")}
            titleId="streak"
            aside={
              multiplier > 1 ? (
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-on-accent tabular-nums">
                  {t("streak.multiplier", { value: format.number(multiplier) })}
                </span>
              ) : null
            }
            className="pb-5"
          >
            {/* L'essentiel : la série, aujourd'hui, et les jokers qui restent. */}
            <div className="flex items-end justify-between gap-4 pt-3">
              <div className="flex flex-col gap-1">
                <p className="font-display text-3xl font-semibold tracking-tight tabular-nums">
                  {t("streak.days", { count: streak.current })}
                </p>
                <p className="text-sm text-soft">
                  {streak.todayActive ? t("streak.todayDone") : t("streak.todayPending")}
                </p>
              </div>
              <div
                className="flex items-center gap-1.5 pb-1"
                title={t("streak.jokers", { count: streak.jokersLeft })}
              >
                <span className="sr-only">{t("streak.jokers", { count: streak.jokersLeft })}</span>
                {Array.from({ length: JOKERS_PER_MONTH }, (_, i) => (
                  <span
                    key={i}
                    aria-hidden
                    className={cn(
                      "size-4 animate-morph rounded-blob motion-reduce:animate-none",
                      i < streak.jokersLeft
                        ? cn("bg-linear-145 inset-shadow-relief", BUBBLE_BODY.entity)
                        : "border-2 border-fg/15",
                    )}
                  />
                ))}
              </div>
            </div>
          </ToneBlock>

          {/* Badges : ceux obtenus, puis les 3 plus proches ; le reste en dépliant. */}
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
            className="flex flex-col pb-4"
          >
            <ShowMoreList
              visible={earnedCount + 3}
              moreLabel={t("badges.all")}
              lessLabel={t("badges.less")}
              className="grid grid-cols-4 gap-x-2 gap-y-4 pt-3 pb-1"
            >
              {badgesSorted.map((badge) => {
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
            </ShowMoreList>
          </ToneBlock>

          {/* Les 7 derniers jours : une colonne de liquide par jour, le total en face. */}
          <ToneBlock
            tone="entity"
            icon={HistoryIcon}
            title={t("history.title")}
            titleId="history"
            aside={
              weekTotal > 0 ? (
                <span className="text-sm font-semibold text-accent tabular-nums">
                  {t("feedback.gain", { xp: weekTotal })}
                </span>
              ) : null
            }
            className="pb-4"
          >
            {weekTotal === 0 ? (
              <p className="pt-3 pb-1 text-sm text-muted">{t("history.empty")}</p>
            ) : (
              <ol className="flex h-32 items-end gap-2 pt-4 pb-1">
                {week.map(({ day, xp }) => (
                  <li key={day} className="flex h-full flex-1 flex-col items-center gap-1.5">
                    <span className="sr-only">
                      {shortDay(day)} : {t("feedback.gain", { xp })}
                    </span>
                    {/* Une colonne de liquide par jour, à l'échelle du meilleur jour. */}
                    <span
                      aria-hidden
                      className="relative w-full flex-1 overflow-hidden rounded-full bg-fg/5"
                    >
                      <span
                        className="absolute inset-x-0 bottom-0 h-(--fill) rounded-full bg-accent transition-[height] duration-700 motion-reduce:transition-none"
                        style={
                          { "--fill": `${Math.round((xp / weekMax) * 100)}%` } as CSSProperties
                        }
                      />
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "text-[0.6875rem] tabular-nums first-letter:uppercase",
                        day === clock.today ? "font-semibold text-fg" : "text-muted",
                      )}
                    >
                      {narrowDay(day)}
                    </span>
                  </li>
                ))}
              </ol>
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
      <span className="h-40 animate-pulse rounded-4xl border border-fg/12" />
      <span className="h-56 animate-pulse rounded-4xl border border-fg/12" />
    </div>
  );
}

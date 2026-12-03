import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getFormatter, getTranslations } from "next-intl/server";

import { BadgeDrop } from "@/components/progress/badge-drop";
import { LiquidProgress } from "@/components/ui/liquid-progress";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { auth } from "@/lib/auth";
import { BADGES, isBadgeKey } from "@/lib/progress/badges";
import { syncProgress } from "@/lib/progress/service";
import { BackBlob } from "@/modules/budget/components/back-link";

/** Détail d'un badge : obtenu (avec sa date) ou à débloquer (avec sa progression). */
export default async function BadgePage({ params }: PageProps<"/progress/badges/[badge]">) {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const { badge: key } = await params;
  if (!isBadgeKey(key)) notFound();

  const [t, format, sync] = await Promise.all([
    getTranslations("progress"),
    getFormatter(),
    syncProgress(userId),
  ]);
  const def = BADGES.find((badge) => badge.key === key)!;
  const badge = sync.badges.find((item) => item.key === key)!;
  const name = t(`badges.items.${key}.name`);

  return (
    <div className="flex flex-col gap-10">
      <PageBackdrop />
      <BackBlob href="/progress" label={t("back")} />

      <header className="flex flex-col items-center gap-5 text-center">
        <BadgeDrop
          icon={def.icon}
          tone={def.tone}
          earned={badge.earned}
          ratio={badge.value / badge.target}
          size="lg"
        />
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
          <p className="text-soft">{t(`badges.items.${key}.desc`)}</p>
        </div>
      </header>

      <section className="flex flex-col gap-3 rounded-4xl bg-surface/70 p-6 inset-shadow-glass">
        {badge.earned ? (
          <p className="text-center text-sm font-medium text-accent">
            {badge.unlockedAt
              ? t("badges.earnedOn", {
                  date: format.dateTime(badge.unlockedAt, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: sync.clock.timeZone,
                  }),
                })
              : t("quests.done")}
          </p>
        ) : (
          <>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium text-muted">{t("badges.locked")}</span>
              <span className="text-soft tabular-nums">
                {t("badges.progress", { value: badge.value, target: badge.target })}
              </span>
            </div>
            <LiquidProgress
              value={badge.value}
              max={badge.target}
              label={name}
              valueText={t("badges.progress", { value: badge.value, target: badge.target })}
            />
          </>
        )}
      </section>
    </div>
  );
}

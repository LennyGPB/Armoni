import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";

import { ArrowLeftIcon, DumbbellIcon } from "@/components/ui/icons";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import { LinkedBlocks, ToneBlock } from "@/components/ui/tone-block";
import { auth } from "@/lib/auth";
import { ProgramChange, SportPreferences } from "@/modules/sport/components/program-editor";
import { PlanStarter } from "@/modules/sport/components/plan-starter";
import { getActivePlan, getSportSettings } from "@/modules/sport/service";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("sport.program");
  return { title: t("title") };
}

/** Programme : la semaine type, sa modification en langage naturel, les préférences. */
export default async function ProgramPage() {
  await connection();
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");
  const [t, tMoments, format, locale, plan, settings] = await Promise.all([
    getTranslations("sport.program"),
    getTranslations("routines.moments"),
    getFormatter(),
    getLocale(),
    getActivePlan(userId),
    getSportSettings(userId),
  ]);
  const dayName = (day: number) => {
    const name = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(2026, 0, 4 + day)),
    );
    return name.charAt(0).toLocaleUpperCase() + name.slice(1);
  };

  return (
    <div className="flex flex-col gap-8">
      <PageBackdrop />
      <div className="flex items-center gap-4">
        <Link
          href="/sport"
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">{t("title")}</h1>
          {plan ? (
            <p className="text-sm text-muted">
              {t("since", {
                date: format.dateTime(plan.createdAt, { day: "numeric", month: "long" }),
              })}
            </p>
          ) : null}
        </div>
      </div>

      {plan ? (
        <>
          {plan.note ? (
            <p className="rounded-3xl border border-accent/25 px-5 py-4 text-sm leading-relaxed text-soft">
              {plan.note}
            </p>
          ) : null}
          {plan.instruction ? (
            <p className="text-sm text-muted">{t("asked", { text: plan.instruction })}</p>
          ) : null}
          {/* La semaine type : une séance = un bloc, reliés par un col liquide. */}
          <div className="flex flex-col">
            <LinkedBlocks>
              {plan.sessions.map((s) => (
                <ToneBlock
                  key={s.id}
                  tone="sport"
                  icon={DumbbellIcon}
                  title={`${dayName(s.day)}${s.moment ? ` · ${tMoments(s.moment)}` : ""}`}
                  titleId={`session-${s.id}`}
                  aside={
                    <span className="shrink-0 rounded-full bg-module-sport/12 px-2.5 py-0.5 text-xs font-semibold text-module-sport tabular-nums">
                      {s.durationMin} min
                    </span>
                  }
                >
                  <div className="flex flex-col gap-1 pt-2">
                    <h3 className="font-display text-xl font-semibold tracking-tight">{s.title}</h3>
                    {s.focus ? <p className="text-sm text-muted">{s.focus}</p> : null}
                  </div>
                  <ul className="flex flex-col divide-y divide-border pb-1">
                    {s.exercises.map((e) => (
                      <li key={e.key} className="flex flex-col gap-1 py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-medium">{e.name}</span>
                          <span className="shrink-0 font-display text-sm font-semibold text-module-sport tabular-nums">
                            {e.reps !== null
                              ? t("setsReps", { sets: e.sets, reps: e.reps })
                              : t("setsDuration", { sets: e.sets, seconds: e.durationSec ?? 0 })}
                            {e.weightKg ? ` · ${e.weightKg} kg` : ""}
                          </span>
                        </div>
                        <p className="text-sm text-muted">{e.description}</p>
                        <p className="text-xs text-muted">{t("rest", { seconds: e.restSec })}</p>
                      </li>
                    ))}
                  </ul>
                </ToneBlock>
              ))}
            </LinkedBlocks>
          </div>
          <ProgramChange />
        </>
      ) : (
        <PlanStarter />
      )}

      <SportPreferences
        preferredDays={settings.preferredDays}
        maxMinutes={settings.maxMinutes}
        careAreas={settings.careAreas}
      />
    </div>
  );
}
